import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { servePages } from '../scripts/serve-pages.mjs'

const themes = {
  portfolio: 'Portefølje',
  nordoy: 'Nordøy',
  hysvaer: 'Hysvær',
  training: 'Trening',
}
type Theme = keyof typeof themes

const widths = [390, 1440, 320] as const
type Width = (typeof widths)[number]
type Journey = (page: Page, region: Locator, nb: boolean) => Promise<Locator | Page>

const journeys = {
  'table-controls': async (page, region, nb) => {
    await region.getByRole('combobox', { name: nb ? 'Søk i materialer: Alle varer' : 'Search materials: All stock' }).click()
    await page.getByRole('option', { name: nb ? 'Bomull' : 'Cotton', exact: true }).click()
    await expect(region.getByRole('row', { name: nb ? 'Bomull 24' : 'Cotton 24' })).toBeVisible()
    await expect(region.getByRole('status')).toHaveText(nb ? '1 av 4 materialer' : '1 of 4 materials')
    return region
  },
  combobox: async (page, region, nb) => {
    await region.getByRole('button', { name: nb ? 'Vis materialer' : 'Show materials' }).click()
    const list = page.getByRole('listbox')
    await expect(list).toBeInViewport()
    await expect(list.getByRole('option', { name: nb ? /Valnøttplate/ : /Walnut board/ })).toBeDisabled()
    return page
  },
  'writing-fields': async (_page, region, nb) => {
    const field = region.getByRole('textbox', { name: nb ? 'Merknad til prøvetrykk' : 'Proofing note' })
    const message = nb ? 'Skriv en merknad til prøvetrykket.' : 'Enter a proofing note.'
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
  'note-review': async (page, region, nb) => {
    await region.getByRole('searchbox', { name: nb ? 'Søk i notater' : 'Search notes' }).fill(nb ? 'papir' : 'paper')
    await region.getByRole('button', { name: nb ? 'Les notat' : 'Review note' }).press('Enter')
    const dialog = page.getByRole('dialog', { name: nb ? 'Notat · Papirets fiberretning' : 'Review: Paper grain' })
    await expect(dialog).toBeInViewport({ ratio: 1 })
    const close = dialog.getByRole('button', { name: nb ? 'Tilbake' : 'Back to notes' })
    await expect(close).toBeFocused()
    await expect(dialog.locator(':focus-visible')).toHaveText(nb ? 'Tilbake' : 'Back to notes')
    return page
  },
} satisfies Record<string, Journey>

type Specimen = keyof typeof journeys
type Case = { specimen: Specimen; theme: Theme; width: Width }

const pullRequestCases: Case[] = [
  { specimen: 'table-controls', theme: 'portfolio', width: 1440 },
  { specimen: 'combobox', theme: 'hysvaer', width: 390 },
  { specimen: 'writing-fields', theme: 'nordoy', width: 390 },
  { specimen: 'note-review', theme: 'training', width: 1440 },
  { specimen: 'table-controls', theme: 'training', width: 320 },
]
const releaseCases: Case[] = (Object.keys(journeys) as Specimen[]).flatMap((specimen) =>
  (Object.keys(themes) as Theme[]).flatMap((theme) => widths.map((width) => ({ specimen, theme, width }))),
)

const scope = process.env.CATALOG_VISUAL_SCOPE ?? 'pr'
if (scope !== 'pr' && scope !== 'release') throw new Error('CATALOG_VISUAL_SCOPE must be pr or release')

const capture = { animations: 'disabled', caret: 'hide', scale: 'css' } as const

async function prepare(page: Page, url: string, { specimen, theme, width }: Case) {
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
  await page.addStyleTag({ content: `
    *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
    ${width === 320 ? 'html { font-size: 200% !important; }' : ''}
  ` })
  const badge = page.locator('.release-tag')
  await expect(badge).toHaveText(/^v\d+\.\d+\.\d+$/)
  if (url === candidate.url) {
    const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
    await expect(badge).toHaveText('v' + version)
  }
  await badge.evaluate(node => { node.textContent = 'v0.00.0' })
  const root = page.locator('html')
  const nb = (await root.getAttribute('lang')) === 'nb'
  const legacy = !nb && theme === 'training'
  await page.getByRole('button', { name: legacy ? 'Ink' : themes[theme], exact: true }).click()
  await expect(root).toHaveAttribute('data-theme', legacy ? 'ink' : theme)
  if (width === 320) await expect(root).toHaveCSS('font-size', '32px')
  await page.evaluate(() => document.fonts.ready)
  const region = page.locator(`#${specimen}`)
  await region.evaluate((element) => element.scrollIntoView({ block: 'start' }))
  const target = await journeys[specimen](page, region, nb)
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
      const target = await prepare(basePage, base.url, entry)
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
