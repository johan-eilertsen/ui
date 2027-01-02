import { test, expect, type Page } from '@playwright/test'
import { checkInterface } from '../standard/check-interface.mjs'

async function open(page: Page, section: string) {
  const sample = page.locator('#' + section)
  await sample.locator('.specimen-body > summary').click()
  return sample
}

for (const width of [320,390,768,1024,1260]) {
  for (const size of [100,200]) {
    test('compositions at ' + width + 'px and ' + size + '%', async ({page}) => {
      await page.setViewportSize({width,height:940})
      await page.goto('./#data-table')
      if (size === 200) await page.addStyleTag({content:'html{font-size:200%}'})
      const material = page.locator('#combobox')
      await material.getByRole('button',{name:'Vis materialer'}).click()
      const popup = material.locator('[data-slot=combobox-content]')
      await expect(popup).toBeVisible()
      const field = await material.locator('[data-slot=combobox-input-group]').boundingBox()
      await expect.poll(async () => Math.abs((await popup.boundingBox())!.width - field!.width)).toBeLessThan(2)
      await expect(material.getByRole('option')).toHaveCount(4)
      expect(await material.getByRole('option').evaluateAll(items => items.every(node => {
        const [text, code] = [...node.querySelectorAll('span')].map(e => e.getBoundingClientRect())
        return text.right <= code.left + 1 || text.bottom <= code.top + 1
      }))).toBe(true)
      await page.keyboard.press('Escape')
      const section = await open(page, 'data-table')
      const input = section.getByRole('combobox')
      await expect(input).toBeVisible()
      await section.getByRole('switch').click()
      const roles = {background:'#eeeee8', foreground:'#212421', signal:'#be321d'}
      await checkInterface(page, {filters:3, tables:1, roles})
      await input.click()
      const tabs = page.getByRole('tablist', {name:'Papirflate'})
      await tabs.getByRole('tab',{name:'Glatt'}).click()
      await expect(page.getByRole('option')).toHaveText(['Pergament'])
      await expect(section.locator('[data-slot=table-filter-count]')).toContainText('200 av 200')
      await tabs.getByRole('tab',{name:'Alle'}).click()
      await expect(page.getByRole('option')).toHaveCount(3)
      await input.fill('Bomull')
      await page.getByRole('option',{name:'Bomull',exact:true}).click()
      const count = section.locator('[data-slot=table-filter-count]')
      await expect(count).toContainText('67 av 200')
      await section.getByRole('button',{name:'Visningsvalg'}).click()
      await page.getByRole('menuitem',{name:'Skjul vekt'}).click()
      await expect(section.getByRole('columnheader',{name:'Vekt'})).toHaveCount(0)
      await input.press('Backspace')
      await expect(section.locator('[data-marked]')).toHaveCount(1)
      await input.press('Backspace')
      await expect(count).toContainText('200 av 200')
      await expect(input).toBeFocused()
      await input.fill('no-such-sample')
      await input.press('Escape')
      await expect(section.locator('[data-slot=selection-empty]')).toBeVisible()
      await section.getByRole('button',{name:'Nullstill'}).click()
      await expect(input).toBeFocused()
      const detail = section.getByRole('button',{name:'Prøvetrykk 001',exact:true})
      await detail.click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(detail).toBeFocused()
      await section.getByRole('checkbox',{name:'Sammenlign 001'}).click()
      await input.fill('002')
      await input.press('Escape')
      await expect(section.getByRole('button',{name:'Fjern 001'})).toBeVisible()
      await checkInterface(page, {filters:3,tables:1})
      const form = await open(page, 'fields')
      await form.getByRole('radio',{name:'Begge sider'}).click()
      await form.getByRole('checkbox').click()
      await expect(form.getByRole('status')).toContainText('Tosidig · med omslag')
      await form.getByLabel('Fra',{exact:true}).fill('2026-07-10')
      await form.getByLabel('Til',{exact:true}).fill('2026-07-09')
      await expect(form.getByLabel('Til',{exact:true})).toHaveAttribute('aria-invalid','true')
      const state = await open(page, 'page-states')
      await expect(state.getByText('Tre prøvetrykk er klare.')).toBeVisible()
      await state.getByRole('button',{name:'Laster',exact:true}).click()
      await expect(state.getByText('Laster prøvetrykk')).toBeAttached()
      await expect(state.getByText('Tre prøvetrykk er klare.')).toBeVisible()
      await state.getByRole('button',{name:'Feil',exact:true}).click()
      await expect(state.getByText('Køen er frakoblet.')).toBeVisible()
      await expect(state.getByText('Tre prøvetrykk er klare.')).toBeVisible()
      await state.getByRole('button',{name:'Prøv igjen'}).click()
      await state.getByRole('button',{name:'Lukk melding'}).click()
      const explorer = await open(page, 'explorer')
      await explorer.getByRole('button',{name:'B på kartet'}).click()
      await expect(explorer.getByRole('button',{name:'Trykkeri',exact:true})).toHaveAttribute('aria-pressed','true')
      await explorer.getByRole('button',{name:'Neste'}).click()
      await expect(explorer.getByRole('img',{name:'Lager'})).toBeVisible()
      const foundation = await open(page, 'interface-standard')
      await foundation.getByRole('button',{name:'320',exact:true}).click()
      await foundation.getByRole('link',{name:'← Verksted'}).click()
      await expect(foundation.getByRole('link',{name:'← Verksted'})).toHaveCount(0)
      await checkInterface(page, {filters:3,tables:1})
      await expect(state.getByText('Tre prøvetrykk er klare.')).toBeVisible()
      await page.getByRole('button',{name:'Trening',exact:true}).click()
      await expect(checkInterface(page,{filters:3,roles})).rejects.toThrow('unexpected-background')
      await checkInterface(page,{filters:3,roles:{background:'#000020'}})
    })
  }
}

test('discards an obsolete response even if the loader ignores abort', async ({ page }) => {
  await page.clock.install()
  await page.goto('./#page-states')
  const state = await open(page, 'page-states')
  await state.getByRole('button', {name:'Laster',exact:true}).click()
  await expect(state.getByText('Laster prøvetrykk')).toBeAttached()
  await state.getByRole('button', {name:'Tom',exact:true}).click()
  await expect(state.getByText('Ingen prøvetrykk i kø.')).toBeVisible()
  await page.clock.fastForward(2500)
  await expect(state.getByText('Ingen prøvetrykk i kø.')).toBeVisible()
  await expect(state.getByText('To forsinkede prøvetrykk.')).toHaveCount(0)
})

const productThemes = [
  ['Portefølje', 'portfolio', '#eeeee8'],
  ['Nordøy', 'nordoy', '#f4efe4'],
  ['Hysvær', 'hysvaer', 'oklch(0.965 0.012 89)'],
  ['Trening', 'training', '#000020'],
  ['Solkysten', 'coast', '#f5fbff'],
  ['Film', 'film', '#f5f4ed'],
  ['Feltbok', 'field', '#f8f7f0'],
  ['Laboratorium', 'lab-paper', '#edf2f2'],
  ['Nattfelt', 'night', '#101814'],
  ['Mitt rom', 'room', '#fdfcf9'],
  ['Mitt rom · mørk', 'room-dark', '#1c1d1a'],
  ['Konsulent', 'consulting', '#0c0c0b'],
] as const

for (const width of [320, 390, 1260]) {
  test('keeps product themes on one line at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('./')
    const root = page.locator('html')
    await expect(root).toHaveAttribute('lang', 'nb')
    const choices = page.getByRole('group', { name: 'Velg tema' })
    await expect(choices.getByRole('button')).toHaveText(productThemes.map(([label]) => label))
    for (const [label, id, background] of productThemes) {
      const button = choices.getByRole('button', { name: label, exact: true })
      await button.click()
      await expect(root).toHaveAttribute('data-theme', id)
      await expect(choices.locator('[aria-pressed=true]')).toHaveText(label)
      await page.evaluate(() => document.fonts.ready)
      const layout = await choices.evaluate((node, expected) => {
        const center = (child: Element) => {
          const box = child.getBoundingClientRect()
          return Math.round(box.top + box.height / 2)
        }
        const row = Array.from(node.closest('header')!.querySelectorAll('.wordmark, .repo-link, button')).filter(child => child.getClientRects().length).map(center)
        const swatch = document.createElement('span')
        swatch.style.backgroundColor = expected
        document.body.append(swatch)
        const color = getComputedStyle(swatch).backgroundColor
        swatch.remove()
        return {
          heightDelta: Math.max(...row) - Math.min(...row),
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          background: getComputedStyle(document.body).backgroundColor,
          expected: color,
        }
      }, background)
      expect(layout.heightDelta, label).toBeLessThanOrEqual(1)
      expect(layout.overflow, label).toBeLessThanOrEqual(0)
      expect(layout.background, label).toBe(layout.expected)
    }
  })
}

test.describe('touch dismissal', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 800 } })

  test('Escape cancels the first pending tap without blocking a fresh tap', async ({ page }) => {
    await page.goto('./#filter-combobox')
    const field = page.locator('#filter-combobox').getByRole('combobox')
    const list = page.getByRole('listbox')
    await page.clock.install()
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
    await field.tap()
    await expect(field).toBeFocused()
    await page.keyboard.press('Escape')
    await page.clock.runFor(300)
    await expect(list).toBeHidden()
    await expect(field).toHaveAttribute('aria-expanded', 'false')
    await expect(field).toBeFocused()
    await page.clock.resume()
    await field.tap()
    await expect(list).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(list).toBeHidden()
  })

  test('a press in an open filter cannot reopen it after Escape', async ({ page }) => {
    await page.goto('./#filter-combobox')
    const field = page.locator('#filter-combobox').getByRole('combobox')
    const list = page.getByRole('listbox')
    await field.tap()
    await expect(list).toBeVisible()
    await page.clock.install()
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
    await field.tap()
    await page.keyboard.press('Escape')
    await page.clock.runFor(300)
    await expect(list).toBeHidden()
    await expect(field).toBeFocused()
    await page.clock.resume()
    await field.tap()
    await expect(list).toBeVisible()
    await page.getByRole('option', { name: 'Matt', exact: true }).tap()
    await expect(field).toBeFocused()
    await field.press('Backspace')
    await expect(page.locator('#filter-combobox [data-marked]')).toHaveText('Matt')
    await field.press('Backspace')
    await expect(page.locator('#filter-combobox [data-slot=filter-combobox-chip]')).toHaveCount(0)
    await field.press('a')
    await field.press('Backspace')
    await expect(list).toBeVisible()
    await field.press('Tab')
    await expect(page.getByRole('tab', { name: 'Alle', exact: true })).toBeFocused()
  })
})

for (const [width, size] of [[320, 200], [390, 100], [390, 200]] as const) {
  test(`mobile catalog drawer at ${width}px and ${size}% text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 })
    await page.goto('./#select')
    await page.addStyleTag({ content: `html { font-size: ${size}% !important }` })
    const menu = page.getByRole('button', { name: 'Åpne meny', exact: true })
    const panel = page.getByRole('dialog', { name: 'KATALOG' })
    const close = panel.getByRole('button', { name: 'Lukk meny' })
    const nav = page.getByRole('navigation', { name: 'KATALOG' })
    await expect(nav).toHaveCount(0)
    const themes = page.getByRole('group', { name: 'Velg tema' })
    for (const choice of await themes.getByRole('button').all()) {
      await choice.click()
      await page.evaluate(() => document.fonts.ready)
      await expect(choice).toHaveAttribute('aria-pressed', 'true')
      await expect(choice).toBeInViewport({ ratio: 0.995 })
    }
    await expect(menu).toBeInViewport({ ratio: 1 })
    await menu.press('Enter')
    await expect(panel).toBeVisible()
    await expect(close).toBeFocused()
    await expect(nav.getByRole('link')).toHaveCount(23)
    await expect(nav.locator('[aria-current]')).toHaveAttribute('href', '#select')
    const box = (await panel.boundingBox())!
    expect(box.x).toBe(0)
    expect(box.width).toBeLessThan(width)
    expect(await panel.locator('.drawer-scroll').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    await page.keyboard.press('Escape')
    await expect(menu).toBeFocused()
    await menu.click()
    await page.mouse.click(width - 8, 150)
    await expect(panel).toBeHidden()
    await menu.click()
    await close.click()
    await expect(menu).toBeFocused()
    await menu.click()
    const last = nav.getByRole('link').last()
    await last.scrollIntoViewIfNeeded()
    await expect(close).toBeInViewport({ ratio: 1 })
    await last.click()
    await expect(panel).toBeHidden()
    await expect(page).toHaveURL(/#print-order$/)
    await expect(page.locator('#print-order')).toBeFocused()
    await expect(page.locator('#print-order-title')).toBeInViewport()
    await menu.click()
    await expect(nav.locator('[aria-current]')).toHaveAttribute('href', '#print-order')
    await expect(nav.locator('[aria-current]')).toBeInViewport()
    await expect(panel.getByRole('link', { name: 'Assembly UI, forsiden' })).toHaveAttribute('href', '/')
    await expect(panel.getByRole('link', { name: 'Assembly UI på GitHub' })).toHaveAttribute('href', 'https://github.com/johan-eilertsen/ui')
    await page.setViewportSize({ width: 1800, height: 860 })
    await page.addStyleTag({ content: 'html { font-size: 100% !important }' })
    await expect(panel).toBeHidden()
    await expect(menu).toBeHidden()
    await expect(nav.getByRole('link')).toHaveCount(23)
    await expect(nav.locator('[aria-current]')).toHaveAttribute('href', '#print-order')
    await page.goBack()
    await expect(page).toHaveURL(/#select$/)
  })
}

test('compares two product pages, preserves focus and adapts actions to the frame', async ({page}) => {
  await page.setViewportSize({ width: 390, height: 880 })
  await page.goto('./')
  await page.getByRole('button',{name:'Åpne meny'}).click()
  await page.getByRole('link',{name:'Sammenlign temaer'}).click()
  await expect(page.locator('#verksted')).toBeFocused()
  await page.getByText('Prøv to temaer og tre skjermbredder', {exact:true}).click()
  const first = page.frameLocator('iframe[title="Eksempel 1"]')
  const second = page.frameLocator('iframe[title="Eksempel 2"]')
  await expect(first.locator('html')).toHaveAttribute('data-theme', 'portfolio')
  await expect(second.locator('html')).toHaveAttribute('data-theme', 'training')
  await page.getByRole('combobox', {name:'Tema 2',exact:true}).click()
  await page.getByRole('option', {name:'Hysvær'}).click()
  await expect(second.locator('html')).toHaveAttribute('data-theme', 'hysvaer')
  const menu = first.getByRole('button', {name:'Flere handlinger'})
  await menu.click()
  await first.getByRole('menuitem', {name:'Merk som gjennomgått'}).click()
  await expect(first.getByRole('status')).toHaveText('Gjennomgått')
  const details = first.getByRole('button', {name:'Detaljer'})
  await details.click()
  await expect(first.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(details).toBeFocused()
  await first.getByRole('button', {name:'Rediger'}).click()
  const input = first.getByRole('textbox', {name:'Tittel'})
  await input.fill(' ')
  await input.press('Enter')
  await expect(first.getByRole('alert')).toBeFocused()
  await input.fill('Høstutstilling')
  await first.getByRole('button', {name:'Lagre'}).click()
  await expect(first.getByRole('heading', {name:'Høstutstilling'})).toBeVisible()
  await expect(second.getByRole('heading', {name:'Vårutstilling'})).toBeVisible()
  for (const width of [768,1260,320]) {
    await page.getByRole('group', {name:'Skjermbredde i piksler'}).getByRole('button', {name:String(width)}).click()
    await expect.poll(() => first.locator('html').evaluate(node => node.clientWidth)).toBe(width)
    await expect(menu).toHaveCount(width === 320 ? 1 : 0)
    const row = first.getByRole('group', {name:'Plakathandlinger'})
    const positions = await row.getByRole('button').evaluateAll(items => items.map(item => {
      const {top,height} = item.getBoundingClientRect()
      return [top,height].join('/')
    }))
    expect(new Set(positions).size).toBe(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.locator('#data-table .specimen-source summary').click()
  await expect(page.locator('#data-table .source-content')).toContainText('filter-combobox')
})

test('rejects undeclared collections, untranslated labels and incorrect rendering', async ({ page }) => {
  await page.setContent('<html lang="nb"><body><button id="save">Lagre</button><table id="list"><tr><td>Demo</td></tr></table><ul hidden data-collection-view><li>Demo</li></ul></body></html>')
  const expected = { filters:0, theme:false, language:'nb', labels:{'#save':'Lagre'},
    inventory:[{selector:'#list', filter:false}] }
  await checkInterface(page, expected)
  await expect(checkInterface(page, {...expected, language:'en'})).rejects.toThrow('language')
  await expect(checkInterface(page, {...expected, labels:{'#save':'Save'}})).rejects.toThrow('translation')
  await expect(checkInterface(page, {...expected, typography:{'#save':{fontSize:'1px'}}})).rejects.toThrow('typography')
  await expect(checkInterface(page, {...expected, inventory:[{selector:'#list',filter:'#missing'}]})).rejects.toThrow('collection-filter')
  await page.locator('body').evaluate(node => node.insertAdjacentHTML('beforeend','<table><tr><td>Extra</td></tr></table>'))
  await expect(checkInterface(page, expected)).rejects.toThrow('unregistered-collection')
  await page.locator('table').evaluateAll(nodes => nodes.forEach(node => node.remove()))
  await page.locator('ul').evaluate(node => {node.hidden = false})
  await expect(checkInterface(page, {...expected,inventory:[]})).rejects.toThrow('unregistered-collection')
  await checkInterface(page, {...expected,inventory:[{selector:'ul',filter:false}]})
})
