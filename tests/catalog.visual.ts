import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { servePages } from '../scripts/serve-pages.mjs'

const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))

const themes = {
  portfolio: 'Portefølje',
  nordoy: 'Nordøy',
  hysvaer: 'Hysvær',
  ink: 'Ink',
}
type Theme = keyof typeof themes

const widths = [390, 1440, 320] as const
type Width = (typeof widths)[number]
type Journey = (page: Page, region: Locator) => Promise<Locator | Page>

const journeys = {
  'table-controls': async (page, region) => {
    await region.getByRole('combobox', { name: 'Search materials: All stock' }).click()
    await page.getByRole('option', { name: 'Cotton', exact: true }).click()
    await expect(region.getByRole('row', { name: 'Cotton 24' })).toBeVisible()
    await expect(region.getByRole('status')).toHaveText('1 of 4 materials')
    return region
  },
  combobox: async (page, region) => {
    await region.getByRole('button', { name: 'Show materials' }).click()
    const list = page.getByRole('listbox')
    await expect(list).toBeInViewport()
    await expect(list.getByRole('option', { name: /Walnut board/ })).toBeDisabled()
    return page
  },
  'writing-fields': async (_page, region) => {
    const field = region.getByRole('textbox', { name: 'Proofing note' })
    const message = 'Enter a proofing note.'
    expect(await field.evaluate((element: HTMLTextAreaElement, message) => {
      const hint = document.getElementById(element.getAttribute('aria-describedby')!)!
      hint.setAttribute('role', 'alert')
      hint.textContent = message
      element.setAttribute('aria-invalid', 'true')
      return element.validity.valueMissing
    }, message)).toBe(true)
    await expect(field).toHaveAccessibleDescription(message)
    await expect(region.getByRole('alert')).toHaveText(message)
    return region
  },
  'note-review': async (page, region) => {
    await region.getByRole('searchbox', { name: 'Search notes' }).fill('paper')
    await region.getByRole('button', { name: 'Review note' }).press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Review: Paper grain' })
    await expect(dialog).toBeInViewport({ ratio: 1 })
    const close = dialog.getByRole('button', { name: 'Back to notes' })
    await expect(close).toBeFocused()
    await expect(dialog.locator(':focus-visible')).toHaveText('Back to notes')
    return page
  },
} satisfies Record<string, Journey>

type Specimen = keyof typeof journeys
type Case = { specimen: Specimen; theme: Theme; width: Width }

const pullRequestCases: Case[] = [
  { specimen: 'table-controls', theme: 'portfolio', width: 1440 },
  { specimen: 'combobox', theme: 'hysvaer', width: 390 },
  { specimen: 'writing-fields', theme: 'nordoy', width: 390 },
  { specimen: 'note-review', theme: 'ink', width: 1440 },
  { specimen: 'table-controls', theme: 'ink', width: 320 },
]
const releaseCases: Case[] = (Object.keys(journeys) as Specimen[]).flatMap((specimen) =>
  (Object.keys(themes) as Theme[]).flatMap((theme) => widths.map((width) => ({ specimen, theme, width }))),
)

const scope = process.env.CATALOG_VISUAL_SCOPE ?? 'pr'
if (scope !== 'pr' && scope !== 'release') throw new Error('CATALOG_VISUAL_SCOPE must be pr or release')

const capture = { animations: 'disabled', caret: 'hide', scale: 'css' } as const

const addedIndexLinks = [
  { id: 'selection-filters', number: '16', name: 'Selection filters' },
  { id: 'selection-comparison', number: '17', name: 'Selection comparison' },
]

async function prepare(page: Page, url: string, { specimen, theme, width }: Case, reference = false) {
  const issues: string[] = []
  page.on('pageerror', (error) => issues.push(error.message))
  await page.route('**/*', (route) => {
    const request = route.request().url()
    if (new URL(request).origin === new URL(url).origin) return route.continue()
    issues.push(`Unexpected request: ${request}`)
    return route.abort()
  })
  const response = await page.goto(url)
  expect(response?.ok(), `Catalog must load at ${url}`).toBe(true)
  if (reference) {
    await page.locator('.release-tag').evaluate((tag, release) => {
      const releaseText = tag.lastChild
      if (releaseText?.nodeType !== Node.TEXT_NODE || releaseText === tag.firstChild) throw new Error('Expected a separate release number text node')
      releaseText.textContent = release
    }, version)
    await page.locator('.catalog-index nav ul').evaluate((list, links) => {
      for (const { id, number, name } of links) {
        if (list.querySelector(`a[href="#${id}"]`)) continue
        const item = document.createElement('li')
        const anchor = document.createElement('a')
        const index = document.createElement('span')
        anchor.href = `#${id}`
        index.className = 'index-number'
        index.setAttribute('aria-hidden', 'true')
        index.textContent = number
        anchor.append(index, name)
        item.append(anchor)
        list.append(item)
      }
    }, addedIndexLinks)
  } else {
    await expect(page.locator('.release-tag')).toHaveText(`v${version}`)
    for (const { id, name } of addedIndexLinks) {
      await expect(page.locator('.catalog-index nav').getByRole('link', { name, exact: true })).toHaveAttribute('href', `#${id}`)
    }
  }
  await page.addStyleTag({ content: `
    *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
    ${width === 320 ? 'html { font-size: 200% !important; }' : ''}
  ` })
  const root = page.locator('html')
  await page.getByRole('button', { name: themes[theme], exact: true }).click()
  await expect(root).toHaveAttribute('data-theme', theme)
  if (width === 320) await expect(root).toHaveCSS('font-size', '32px')
  await page.evaluate(() => document.fonts.ready)
  const region = page.locator(`#${specimen}`)
  await region.evaluate((element) => element.scrollIntoView({ block: 'start' }))
  const target = await journeys[specimen](page, region)
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.fonts.ready)
  expect(issues).toEqual([])
  return target
}

let base: Awaited<ReturnType<typeof servePages>>
let candidate: Awaited<ReturnType<typeof servePages>>

test.beforeAll(async ({}, info) => {
  if (info.config.updateSnapshots !== 'none') throw new Error('Visual comparison does not update snapshots')
  const baseDir = process.env.CATALOG_VISUAL_BASE
  if (!baseDir) throw new Error('Set CATALOG_VISUAL_BASE to the built base revision directory')
  base = await servePages(0, baseDir)
  candidate = await servePages(0, process.env.CATALOG_VISUAL_CANDIDATE ?? 'dist')
})

test.afterAll(() => {
  base?.server.close()
  candidate?.server.close()
})

for (const entry of scope === 'release' ? releaseCases : pullRequestCases) {
  const { specimen, theme, width } = entry
  test.describe(`${specimen} ${theme} ${width}px ${width === 320 ? '200%' : '100%'}`, () => {
    test.use({ viewport: { width, height: 950 } })

    test('matches the base render', async ({ page, context }, info) => {
      const basePage = await context.newPage()
      const target = await prepare(basePage, base.url, entry, true)
      let reference = await target.screenshot(capture)
      await expect.poll(async () => {
        const next = await target.screenshot(capture)
        const stable = next.equals(reference)
        reference = next
        return stable
      }, { message: 'Base render must settle to the same image twice' }).toBe(true)
      await basePage.close()

      const name = 'comparison.png'
      const path = info.snapshotPath(name, { kind: 'screenshot' })
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, reference)
      const actual = await prepare(page, candidate.url, entry)
      try {
        await expect(actual).toHaveScreenshot(name, { ...capture, threshold: 0.01, maxDiffPixels: 0 })
      } catch (error) {
        await writeFile(info.outputPath('comparison-expected.png'), reference)
        throw error
      }
    })
  })
}
