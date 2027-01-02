import { openIndex, closeIndex } from './catalog-navigation'
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const activeRelease = `v${JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version}`

function library(page: Page) {
  return page.getByRole('list', { name: 'Verkstedarkiv' })
}

async function choose(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

test('switches the whole sheet directly without fetching or resetting specimens', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 })
  const initial = await page.goto('./')
  expect(await initial!.text()).toContain('data-theme="portfolio"')
  const root = page.locator('html')
  const themes = page.getByRole('group', { name: 'Velg tema' })
  const heading = page.getByRole('heading', { level: 1 })
  const portfolio = themes.getByRole('button', { name: 'Portefølje' })
  await expect(portfolio).toHaveAttribute('aria-pressed', 'true')
  await expect(themes).toBeInViewport({ ratio: 1 })
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(238, 238, 232)')

  await choose(page, 'Format', 'Trykk')
  await choose(page, 'Sorter etter', 'Navn A–Å')
  await choose(page, 'Papirfinish', 'Blankt')
  const select = page.getByRole('region', { name: 'Valgliste', exact: true })
  await select.getByText('Installasjon og kode').click()
  const table = page.getByRole('table', { name: 'Verkstedlager' })
  const material = table.getByRole('columnheader', { name: 'Materiale' })
  await material.getByRole('button').click()
  const search = page.getByRole('searchbox', { name: 'Søk i notater' })
  await search.fill('skrift')
  await expect(themes).toBeInViewport({ ratio: 1 })
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))

  for (const [id, label, display, displayWeight, body, bodyWeight, radius, background, surface] of [
    ['nordoy', 'Nordøy', 'Fraunces', 500, 'Source Sans 3', 350, '3px', 'rgb(244, 239, 228)', 'rgb(251, 247, 239)'],
    ['hysvaer', 'Hysvær', 'Newsreader', 500, 'Public Sans', 400, '6px', 'oklch(0.965 0.012 89)', 'lab(98.2947 0.0286698 2.67313)'],
    ['training', 'Trening', 'system-ui', 700, 'system-ui', 400, '12.8px', 'rgb(0, 0, 32)', 'rgb(8, 21, 53)'],
    ['portfolio', 'Portefølje', 'Newsreader', 300, 'IBM Plex Mono', 400, '8px', 'rgb(238, 238, 232)', 'rgb(255, 254, 251)'],
  ] as const) {
    const choice = themes.getByRole('button', { name: label, exact: true })
    await choice.focus()
    await choice.press(id === 'hysvaer' ? 'Space' : 'Enter')
    await expect(choice).toBeFocused()
    await expect(themes.locator('[aria-pressed=true]')).toHaveText(label)
    await expect(root).toHaveAttribute('data-theme', id)
    await expect(page.locator('body')).toHaveCSS('background-color', background)
    await expect(heading).toHaveCSS('font-weight', String(displayWeight))
    expect(await heading.evaluate((el) => getComputedStyle(el).fontFamily)).toContain(display)
    await expect(page.locator('body')).toHaveCSS('font-weight', String(bodyWeight))
    expect(await page.locator('body').evaluate((el) => getComputedStyle(el).fontFamily)).toContain(body)
    expect(await page.evaluate(async ({ id, display, displayWeight, body, bodyWeight }) => {
      if (id === 'training') return true
      const faces = await Promise.all([document.fonts.load(`${displayWeight} 32px "${display}"`), document.fonts.load(`${bodyWeight} 16px "${body}"`, 'Portefølje Nordøy Hysvær')])
      return faces.every((matches) => matches.length > 0 && matches.every((face) => face.status === 'loaded'))
    }, { id, display, displayWeight, body, bodyWeight })).toBe(true)

    const finish = select.getByRole('combobox', { name: 'Papirfinish' })
    await expect(finish).toHaveCSS('border-radius', radius)
    await finish.click()
    const popup = page.locator('[data-slot=select-content][data-open]')
    await expect(popup).toHaveCSS('background-color', surface)
    await expect(popup).toHaveCSS('font-family', await page.locator('body').evaluate((el) => getComputedStyle(el).fontFamily))
    await page.keyboard.press('Escape')
    await expect(finish).toBeFocused()

    await expect(library(page).getByRole('listitem')).toHaveCount(2)
    await expect(library(page).getByRole('listitem').first()).toContainText('Atelierbok')
    await expect(finish).toContainText('Blankt')
    await expect(select.locator('details')).toHaveAttribute('open', '')
    await expect(material).toHaveAttribute('aria-sort', 'ascending')
    await expect(search).toHaveValue('skrift')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  }
  expect(requests).toEqual([])
  await page.reload()
  await expect(portfolio).toHaveAttribute('aria-pressed', 'true')
})

test('filters, sorts and recovers to a populated list', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fra del til helhet.')
  await expect(library(page).getByRole('listitem')).toHaveCount(5)
  await choose(page, 'Format', 'Trykk')
  await expect(library(page).getByRole('listitem')).toHaveCount(2)
  await expect(library(page).getByRole('listitem').first()).toContainText('Kartotekkort')
  await choose(page, 'Sorter etter', 'Navn A–Å')
  await expect(library(page).getByRole('listitem').first()).toContainText('Atelierbok')
  await choose(page, 'Format', 'Tekstil')
  await expect(page.getByText('Ingen treff i dette formatet.')).toBeVisible()
  await expect(page.getByText('0 av 5 treff')).toBeVisible()
  await page.getByRole('button', { name: 'Nullstill filter' }).click()
  await expect(library(page).getByRole('listitem')).toHaveCount(5)
  await expect(library(page).getByRole('listitem').first()).toContainText('Atelierbok')
  await expect(page.getByRole('combobox', { name: 'Sorter etter' }).locator('[data-slot=select-value]')).toHaveText('Navn A–Å')
  expect(errors).toEqual([])
})

test('navigates, selects by keyboard and escapes without changing the value', async ({ page }) => {
  await page.goto('./')
  const link = (await openIndex(page)).getByRole('link', { name: 'Valgliste', exact: true })
  await link.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#select$/)
  await openIndex(page)
  await expect(link).toHaveAttribute('aria-current', 'location')
  await closeIndex(page)
  const finish = page.getByRole('combobox', { name: 'Papirfinish' })
  await expect(page.getByRole('combobox', { name: 'Arkstørrelse' })).toBeDisabled()
  await finish.focus()
  await page.keyboard.press('ArrowDown')
  const disabledOption = page.getByRole('option', { name: 'Folie (utilgjengelig)' })
  const selectedValue = finish.locator('[data-slot=select-value]')
  await expect(page.getByRole('option', { name: 'Ubestrøket' })).toBeFocused()
  await expect(disabledOption).toBeDisabled()
  await page.keyboard.press('End')
  await expect(disabledOption).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(selectedValue).toHaveText('Ubestrøket')
  await page.keyboard.press('ArrowUp')
  await expect(page.getByRole('option', { name: 'Blankt' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(selectedValue).toHaveText('Blankt')
  await expect(finish).toBeFocused()
  await expect(page.getByText('Blank overflate med klare, mettede farger.')).toBeVisible()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(selectedValue).toHaveText('Blankt')
  await expect(finish).toBeFocused()
})

test('switches theme, exposes copyable code and serves the pinned item', async ({ page, context, request }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('./')
  const theme = page.getByRole('button', { name: 'Trening', exact: true })
  await theme.click()
  await expect(theme).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'training')
  await page.getByRole('combobox', { name: 'Format' }).click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await expect(page.locator('[data-slot="select-content"]')).toHaveAttribute('data-align-trigger', 'false')
  const popupBackground = await page.locator('[data-slot="select-content"]').evaluate((popup) => getComputedStyle(popup).backgroundColor)
  expect(popupBackground).toBe('rgb(8, 21, 53)')
  await page.keyboard.press('Escape')
  const list = page.getByRole('region', { name: 'Listekontroller' })
  await list.getByText('Installasjon og kode').click()
  await list.getByRole('button', { name: 'Kopier installasjonskommandoen for Listekontroller' }).click()
  const text = await page.evaluate(() => navigator.clipboard.readText())
  expect(text).toMatch(/^npx shadcn@\d+\.\d+\.\d+ add https:\/\/ui\.johaneilertsen\.no\/r\/v\d+\.\d+\.\d+\/list-controls\.json$/)
  await expect(list.getByText('Kommandoen er kopiert.')).toBeVisible()
  await expect(list.locator('pre')).toContainText('<ListControls')
  const source = await list.getByRole('link', { name: 'Vis kildekoden' }).getAttribute('href')
  const response = await request.get(source!)
  expect(response.ok()).toBeTruthy()
  expect((await response.json()).name).toBe('list-controls')
  expect((await request.get('./LICENSE.txt')).ok()).toBeTruthy()
  await page.goto('/r/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fra del til helhet.')
  expect((await request.get('./.env')).status()).toBe(404)
  expect((await request.get('./src/main.tsx')).status()).toBe(404)
})

test('fits a narrow viewport with install instructions open', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('./')
  await page.getByRole('region', { name: 'Listekontroller' }).getByText('Installasjon og kode').click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  await choose(page, 'Format', 'Digitalt')
  await expect(library(page).getByRole('listitem')).toHaveCount(2)
})

test('reflows the header, hero and stock table at 200% text', async ({ page }, info) => {
  const widths = info.project.name === 'mobile' ? [320, 640, 800] : [640, 800, 1024, 1440]
  for (const width of widths) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('./')
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' })
    const header = page.getByRole('banner')
    for (const label of ['Portefølje', 'Nordøy', 'Hysvær', 'Trening']) {
      const context = `${width}px / ${label}`
      const choice = header.getByRole('button', { name: label, exact: true })
      await choice.focus()
      await choice.press('Enter')
      await expect(choice).toHaveAttribute('aria-pressed', 'true')
      const geometry = await page.evaluate(async () => {
        await document.fonts.ready
        const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
        const overlap = (a: DOMRect, b: DOMRect) => a.right > b.left && b.right > a.left && a.bottom > b.top && b.bottom > a.top
        const textRects = (root: Element) => {
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
          const range = document.createRange()
          const boxes: DOMRect[] = []
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.textContent?.trim()) continue
            range.selectNodeContents(node)
            boxes.push(...range.getClientRects())
          }
          return boxes
        }
        const groups = ['.wordmark', '.theme-choices', '.header-actions'].map(rect)
        const diagram = rect('.hero-diagram')
        const title = document.querySelector('.hero h1')!
        const titleBox = title.getBoundingClientRect()
        const titleLines = textRects(title)
        return {
          groupsSeparate: groups.every((group, i) => groups.slice(i + 1).every((next) => !overlap(group, next))),
          headingFits: titleLines.every((line) => line.left >= titleBox.left - 1 && line.right <= titleBox.right + 1 && !overlap(line, diagram)),
          scrollWidth: document.documentElement.scrollWidth,
          cells: [...document.querySelectorAll<HTMLTableCellElement>('.stock-table th')].map((cell) => {
            const button = cell.querySelector('button')!
            return { lines: textRects(button).length, fits: button.getBoundingClientRect().right <= cell.getBoundingClientRect().right + 1 }
          }),
        }
      })
      expect.soft(geometry.groupsSeparate, `${context} header groups`).toBe(true)
      expect.soft(geometry.headingFits, `${context} title and diagram`).toBe(true)
      expect.soft(geometry.scrollWidth, `${context} page width`).toBeLessThanOrEqual(width)
      expect.soft(geometry.cells, `${context} readable column labels`).toEqual([{ lines: 1, fits: true }, { lines: 1, fits: true }])
    }
    await (await openIndex(page)).getByRole('link', { name: 'Tabellkontroller' }).click()
    const heading = page.getByRole('heading', { name: 'Tabellkontroller' })
    await expect(heading).toBeInViewport()
    const banner = (await header.boundingBox())!
    expect.soft((await heading.boundingBox())!.y, `${width}px anchor below sticky header`).toBeGreaterThanOrEqual(banner.y + banner.height)
    if (width === 320) {
      const table = page.getByRole('table', { name: 'Verkstedlager' })
      const scroller = table.locator('..')
      const scrolls = await scroller.evaluate((el) => el.scrollWidth > el.clientWidth && getComputedStyle(el).overflowX === 'auto')
      expect.soft(scrolls, '320px stock table scrolls locally').toBe(true)
      if (scrolls) {
        await scroller.focus()
        await scroller.press('ArrowRight')
        await expect.poll(() => scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
        const sheets = table.getByRole('columnheader', { name: 'Ark' })
        await sheets.getByRole('button').press('Enter')
        await expect(sheets).toHaveAttribute('aria-sort', 'ascending')
      }
    }
  }
})

test('opens a deep link and keeps instructions available when clipboard fails', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('Unavailable')) } })
  })
  await page.goto('./#select')
  const section = page.getByRole('region', { name: 'Valgliste', exact: true })
  await expect(section.getByRole('heading')).toBeInViewport()
  await section.getByText('Installasjon og kode').click()
  await section.getByRole('button', { name: 'Kopier installasjonskommandoen for Valgliste' }).click()
  await expect(section.getByText('Kunne ikke kopiere. Marker kommandoen ovenfor.')).toBeVisible()
  await expect(section.getByText(/shadcn@.*\/select\.json/)).toBeVisible()
})

test('resolves registry, license and home links from both catalog paths', async ({ page, request }) => {
  for (const path of ['/', '/r/']) {
    await page.goto(path)
    for (const [section, item] of [['Valgliste', 'select'], ['Listekontroller', 'list-controls'], ['Tabellkontroller', 'table-controls'], ['Kombinasjonsfelt', 'combobox']] as const) {
      const link = page.getByRole('region', { name: section, exact: true }).getByRole('link', { name: 'Vis kildekoden', includeHidden: true })
      const href = await link.evaluate((element: HTMLAnchorElement) => element.href)
      const response = await request.get(href)
      expect.soft(response.status(), `${path} ${item}`).toBe(200)
      if (response.ok()) expect.soft((await response.json()).name).toBe(item)
    }
    const license = await page.getByRole('link', { name: 'MIT-lisens' }).evaluate((element: HTMLAnchorElement) => element.href)
    const response = await request.get(license)
    expect.soft(response.status(), `${path} license`).toBe(200)
    if (response.ok()) expect.soft(await response.text()).toContain('MIT License')
    const fontLicense = await page.getByRole('link', { name: 'Skriftlisenser' }).evaluate((element: HTMLAnchorElement) => element.href)
    const fontResponse = await request.get(fontLicense)
    expect.soft(fontResponse.status(), `${path} font licenses`).toBe(200)
    if (fontResponse.ok()) {
      const licenses = await fontResponse.text()
      expect.soft(licenses.match(/SIL OPEN FONT LICENSE Version 1\.1/g)).toHaveLength(7)
      expect.soft(licenses).toContain('The Figtree Project Authors')
      expect.soft(licenses).toContain('The Archivo Project Authors')
    }
    const home = await page.getByRole('link', { name: 'Assembly UI, forsiden' }).evaluate((element: HTMLAnchorElement) => element.pathname)
    expect.soft(home, `${path} home`).toBe('/')
  }
})

test('searches table choices, clears by keyboard and cycles column sorting', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await page.goto('./#table-controls')
  const table = page.getByRole('table', { name: 'Verkstedlager' })
  const firstMaterial = table.locator('tbody tr').first().getByRole('cell').first()
  const column = table.getByRole('columnheader', { name: 'Materiale' })
  const order = column.getByRole('button', { name: 'Materiale' })
  for (const [direction, aria, material] of [['asc', 'ascending', 'Bomull'], ['desc', 'descending', 'Pergament'], ['none', null, 'Lin']] as const) {
    await order.click()
    await expect(order).toHaveAttribute('data-direction', direction)
    if (aria) await expect(column).toHaveAttribute('aria-sort', aria)
    else await expect(column).not.toHaveAttribute('aria-sort')
    await expect(firstMaterial).toHaveText(material)
  }

  const trigger = page.getByRole('combobox', { name: 'Søk i materialer: Alle varer' })
  await trigger.click()
  const field = page.getByRole('combobox', { name: 'Søk i materialer', exact: true })
  await expect(field).toBeFocused()
  await field.fill('unavailable')
  await expect(page.getByText('Ingen materialer funnet.', { exact: true })).toBeVisible()
  await field.fill('bom')
  await expect(page.getByRole('option')).toHaveCount(1)
  await expect(page.getByRole('option', { name: 'Bomull' })).toBeVisible()
  await field.press('Enter')
  const selected = page.getByRole('combobox', { name: 'Søk i materialer: Bomull' })
  await expect(selected).toBeFocused()
  await expect(firstMaterial).toHaveText('Bomull')
  await expect(table.locator('tbody tr')).toHaveCount(1)
  await selected.press('Enter')
  await expect(page.getByRole('option', { name: 'Bomull' })).toHaveAttribute('aria-selected', 'true')
  await field.press('Escape')
  await expect(selected).toBeFocused()
  await page.keyboard.press('Tab')
  const clear = page.getByRole('button', { name: 'Fjern materialfilter' })
  await expect(clear).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(clear).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(table.locator('tbody tr')).toHaveCount(4)
  expect(errors).toEqual([])
})

test('keeps table controls usable in the dark training theme and exposes the pinned install command at narrow widths', async ({ page, context }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('./')
  await page.getByRole('button', { name: 'Trening', exact: true }).click()
  await (await openIndex(page)).getByRole('link', { name: 'Tabellkontroller' }).click()
  const section = page.getByRole('region', { name: 'Tabellkontroller' })
  await section.getByRole('combobox', { name: 'Søk i materialer: Alle varer' }).click()
  const popup = page.getByRole('listbox').locator('..')
  expect(await popup.evaluate((node) => getComputedStyle(node).backgroundColor)).toBe('rgb(8, 21, 53)')
  await page.getByRole('option', { name: 'Lin' }).click()
  await expect(section.getByRole('row', { name: 'Lin 18' })).toBeVisible()
  await section.getByText('Installasjon og kode').click()
  await section.getByRole('button', { name: 'Kopier installasjonskommandoen for Tabellkontroller' }).click()
  await expect(section.getByText('Kommandoen er kopiert.')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/${activeRelease}/table-controls.json`)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
})

test('uses controlled search, button states and repeat selection of the same text file', async ({ page }) => {
  await page.goto('./#note-review')
  const section = page.getByRole('region', { name: 'Les notat' })
  const search = section.getByRole('searchbox', { name: 'Søk i notater' })
  const clear = section.getByRole('button', { name: 'Fjern fil' })
  const review = section.getByRole('button', { name: 'Les notat' })
  const pin = section.getByRole('button', { name: 'Fest notat' })
  await expect(clear).toBeDisabled()
  await expect(pin).toHaveAttribute('aria-pressed', 'false')
  await pin.click()
  await expect(pin).toHaveAttribute('aria-pressed', 'true')
  await search.fill('missing')
  await expect(section.getByText('Ingen notater funnet.')).toBeVisible()
  await expect(review).toBeDisabled()
  await expect(pin).toBeDisabled()
  await search.fill('FARGE')
  await expect(search).toHaveValue('FARGE')
  await expect(section.getByText('Fargeprøver')).toBeVisible()
  await expect(pin).toHaveAttribute('aria-pressed', 'false')
  await expect(review).toBeEnabled()

  const file = section.getByLabel('Legg ved tekstfil')
  await expect(file).toHaveAttribute('accept', '.txt')
  const text = { name: 'swatches.txt', mimeType: 'text/plain', buffer: Buffer.from('ink') }
  async function chooseTextFile() {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), file.click()])
    await chooser.setFiles(text)
    await expect(section.getByText('swatches.txt · 3 byte')).toBeVisible()
    await expect(clear).toBeEnabled()
  }
  await chooseTextFile()
  await clear.click()
  await expect(file).toHaveValue('')
  await expect(file).toBeFocused()
  await expect(clear).toBeDisabled()
  await chooseTextFile()
  await file.setInputFiles({ name: 'letter.txt', mimeType: 'text/plain', buffer: Buffer.from('a') })
  await expect(section.getByText(/^letter\.txt ·/)).toHaveText('letter.txt · 1 byte')
})

test('ports the note dialog over the catalog, restores focus and supports both themes', async ({ page, context, request }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await page.goto('./#note-review')
  const section = page.getByRole('region', { name: 'Les notat' })
  const trigger = section.getByRole('button', { name: 'Les notat' })
  const backdrop = page.locator('[data-slot=dialog-overlay]')
  const search = section.getByRole('searchbox', { name: 'Søk i notater' })
  const theme = page.getByRole('button', { name: 'Trening', exact: true })

  for (const [name, query, color] of [['Papirets fiberretning', 'papir', 'rgb(255, 254, 251)'], ['Skriftprøve', 'skrift', 'rgb(8, 21, 53)']] as const) {
    if (query === 'skrift') await theme.click()
    await search.fill(query)
    if (query === 'papir') {
      await trigger.focus()
      await trigger.press('Enter')
    } else await trigger.click()
    const dialog = page.getByRole('dialog', { name: `Notat · ${name}` })
    const close = dialog.getByRole('button', { name: 'Tilbake' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toBeInViewport({ ratio: 1 })
    await expect(backdrop).toBeVisible()
    expect(await dialog.evaluate((popup) => !popup.closest('#note-review') && getComputedStyle(popup).position === 'fixed')).toBe(true)
    expect(await dialog.evaluate((popup) => getComputedStyle(popup).backgroundColor)).toBe(color)
    await expect(close).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(close).toBeFocused()
    await page.screenshot({ path: info.outputPath(`note-dialog-${query}.png`) })
    if (query === 'papir') await page.keyboard.press('Escape')
    else await close.click()
    await expect(dialog).toHaveCount(0)
    await expect(backdrop).toHaveCount(0)
    await expect(trigger).toBeFocused()
  }

  await section.getByText('Installasjon og kode').click()
  for (const [item, label] of [['button', 'Knapp'], ['input', 'Inndatafelt'], ['dialog', 'Dialog'], ['csp-provider', 'CSP-leverandør']]) {
    await section.getByRole('button', { name: `Kopier installasjonskommandoen for ${label}` }).click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/${activeRelease}/${item}.json`)
    const href = await section.getByRole('link', { name: `Vis kildekoden for ${label}` }).getAttribute('href')
    const response = await request.get(href!)
    expect(response.ok()).toBe(true)
    expect((await response.json()).name).toBe(item)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect(errors).toEqual([])
})

test('searches stock objects, skips unavailable choices and preserves focus when the list closes', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('./#combobox')
  const section = page.getByRole('region', { name: 'Kombinasjonsfelt', exact: true })
  const input = section.getByRole('combobox', { name: 'Lagervare' })
  const popup = section.locator('[data-slot=combobox-content]')
  const trigger = section.getByRole('button', { name: 'Vis materialer' })
  await trigger.click()
  await expect(popup).toBeVisible()
  await expect(section.getByRole('option', { name: /Valnøttplate/ })).toBeDisabled()
  await page.screenshot({ path: info.outputPath('combobox-paper.png') })
  await input.press('Escape')
  await expect(popup).toHaveCount(0)
  await expect(input).toBeFocused()

  await input.fill('rp')
  const option = section.getByRole('option', { name: /Resirkulert papir/ })
  await expect(option).toHaveAttribute('data-highlighted', '')
  await expect(section.getByRole('option')).toHaveCount(1)
  await input.press('Enter')
  await expect(input).toHaveValue('Resirkulert papir')
  await expect(section.getByText('RP · 24 pakker')).toBeVisible()
  await expect(input).toBeFocused()
  await trigger.click()
  await expect(option.locator('[data-slot=combobox-item-indicator]')).toBeVisible()
  await input.press('Escape')

  await section.getByRole('button', { name: 'Fjern materiale' }).click()
  await expect(input).toHaveValue('')
  await expect(section.getByText('Velg et materiale for å se lagerbeholdningen.')).toBeVisible()
  await page.getByRole('button', { name: 'Trening', exact: true }).click()
  await input.fill('not in stock')
  await expect(popup.getByText('Ingen materialer funnet.', { exact: true })).toBeVisible()
  await expect(section.getByRole('option')).toHaveCount(0)
  expect(await popup.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe('rgb(8, 21, 53)')
  await page.screenshot({ path: info.outputPath('combobox-training.png') })
  await input.press('Escape')
  await expect(popup).toHaveCount(0)
  await expect(input).toBeFocused()
  await section.getByText('Installasjon og kode').click()
  await expect(section.locator('pre')).toContainText('<ComboboxList<Material>>')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect(errors).toEqual([])
})
