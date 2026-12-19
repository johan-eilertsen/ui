import { expect, test, type Page } from '@playwright/test'
import { buttonLabelProblems } from '../scripts/check-button-labels.mjs'

const longLabel = 'Unbleached heavyweight cotton rag paper with deckled edges'

async function workshop(page: Page) {
  await page.goto('./#filter-combobox')
  const region = page.getByRole('region', { name: 'Filter combobox' })
  const input = region.getByRole('combobox', { name: 'Workshop filters' })
  const field = region.locator('[data-slot=filter-combobox]')
  const list = page.getByRole('listbox')
  const chips = field.locator('[data-slot=filter-combobox-chip]')
  const strip = field.locator('[data-slot=filter-combobox-chips]')
  const show = region.getByRole('button', { name: 'Show workshop choices' })
  const reset = region.getByRole('button', { name: 'Reset filters' })
  const edit = (label: string) => field.getByRole('button', { name: `Edit ${label}`, exact: true })
  const remove = (label: string) => field.getByRole('button', { name: `Remove ${label}`, exact: true })
  const choose = async (query: string, name: string, touch = false) => {
    await input.fill(query)
    const option = list.getByRole('option', { name, exact: true })
    if (touch) await option.tap()
    else await option.click()
    await expect(list).toBeHidden()
    await expect(input).toHaveValue('')
  }
  return { region, input, field, list, chips, strip, show, reset, edit, remove, choose }
}

test('uses the same list to edit in place, cancel and remove with keyboard and pointer', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const touch = info.project.name === 'mobile'
  const { region, input, field, list, show, chips, edit, remove, choose } = await workshop(page)
  await expect(region.getByRole('combobox')).toHaveCount(1)
  await expect(input).toHaveAttribute('placeholder', 'Search')
  await input.pressSequentially('cotton paper')
  await input.press('ArrowDown')
  await expect(input).toHaveAttribute('aria-activedescendant', /.+/)
  await input.press('Enter')
  await expect(chips).toHaveText(['Cotton paper'])
  await expect(input).toBeFocused()
  await expect(input).toHaveAttribute('placeholder', '')
  await choose('matte', 'Matte finish', touch)

  const editCotton = edit('material: Cotton paper')
  await expect(editCotton).toHaveAccessibleName('Edit material: Cotton paper')
  await expect(editCotton).toHaveText('Cotton paper')
  await expect(editCotton).toHaveAttribute('title', 'Cotton paper')
  await expect(editCotton.locator('svg')).toHaveCount(0)
  const editCottonControl = field.getByLabel('Edit material: Cotton paper', { exact: true })
  const cottonText = editCottonControl.getByText('Cotton paper', { exact: true })
  await show.click()
  const listId = await list.getAttribute('id')
  await expect(list.getByRole('option', { name: 'Cotton paper' })).toHaveCount(0)
  if (touch) await cottonText.tap()
  else await cottonText.click()
  await expect(list).toHaveAttribute('id', listId!)
  await expect(input).toBeFocused()
  await expect(editCottonControl).toHaveAttribute('aria-expanded', 'true')
  await expect(list.getByRole('option')).toHaveText(['Cotton paper', 'Linen board', longLabel])
  await input.fill('satin')
  await expect(page.getByText('No matching choices.', { exact: true })).toBeVisible()
  await input.press('Escape')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('')
  await expect(list).toBeHidden()
  await expect(chips).toHaveText(['Cotton paper', 'Matte finish'])

  await input.press('Shift+Tab')
  await expect(remove('finish: Matte finish')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  await expect(editCotton).toBeFocused()
  await expect(editCotton).not.toHaveCSS('box-shadow', 'none')
  await page.keyboard.press('Space')
  await expect(input).toBeFocused()
  await choose('linen', 'Linen board', touch)
  await expect(chips).toHaveText(['Linen board', 'Matte finish'])

  await edit('material: Linen board').press('Enter')
  await expect(list.getByRole('option')).toHaveText(['Cotton paper', 'Linen board', longLabel])
  await list.getByRole('option', { name: 'Linen board' }).click()
  await expect(list).toBeHidden()
  await expect(chips).toHaveText(['Linen board', 'Matte finish'])
  await expect.poll(() => buttonLabelProblems(field.getByRole('button'))).toEqual([])
  await remove('material: Linen board').press('Enter')
  await expect(input).toBeFocused()
  await expect(list).toBeHidden()
  await expect(chips).toHaveText(['Matte finish'])
  if (touch) await remove('finish: Matte finish').tap()
  else await remove('finish: Matte finish').click()
  await expect(chips).toHaveCount(0)
  await expect(list).toBeHidden()
  await expect(input).toHaveAttribute('placeholder', 'Search')
  await expect(region.getByRole('status')).toHaveText('0 filters selected')
  expect(errors).toEqual([])
})

test('keeps the field stable with long values, overflow, theme and browser text scaling', async ({ page }, info) => {
  const touch = info.project.name === 'mobile'
  if (touch) await page.setViewportSize({ width: 320, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const { region, input, field, list, chips, strip, reset, edit, remove, choose } = await workshop(page)
  if (touch) await page.addStyleTag({ content: 'html { font-size: 200% !important; }' })
  const theme = page.getByRole('button', { name: touch ? 'Ink' : 'Nordøy', exact: true })
  await theme.click()
  await page.evaluate(() => document.fonts.ready)
  await field.scrollIntoViewIfNeeded()
  async function capture(label: string, target: typeof region | Page) {
    const path = info.outputPath(`${label}.png`)
    await target.screenshot({ path, animations: 'disabled', caret: 'hide' })
    await info.attach(label, { path, contentType: 'image/png' })
  }

  const geometry = () => field.evaluate((element) => {
    const { top, height, width } = element.getBoundingClientRect()
    const sectionTop = element.closest('section')!.getBoundingClientRect().top
    return { top: top - sectionTop, height, width }
  })
  const initial = await geometry()
  await capture('empty-field', touch ? field : region)
  await choose('deckled', longLabel, touch)
  await expect.poll(geometry).toEqual(initial)
  for (const [query, name] of [['satin', 'Satin finish'], ['a5', 'A5 sheets'], ['stock', 'In stock'], ['linen', 'Linen board']]) {
    await choose(query, name, touch)
    await expect.poll(geometry).toEqual(initial)
  }
  await expect(chips).toHaveCount(5)
  await field.scrollIntoViewIfNeeded()
  await expect(input).toBeInViewport({ ratio: 1 })
  expect(await input.evaluate((node) => node.clientWidth)).toBeGreaterThan(40)
  const popupColors = await chips.first().evaluate((node) => {
    const css = getComputedStyle(node)
    const probe = document.createElement('div')
    probe.style.backgroundColor = 'var(--secondary)'
    probe.style.color = 'var(--secondary-foreground)'
    node.append(probe)
    const expected = getComputedStyle(probe)
    const result = [css.backgroundColor === expected.backgroundColor, css.color === expected.color]
    probe.remove()
    return result
  })
  expect(popupColors).toEqual([true, true])
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)

  const last = remove('material: Linen board')
  if (touch) {
    await expect.poll(() => strip.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeGreaterThan(0)
    const box = (await strip.boundingBox())!
    const client = await page.context().newCDPSession(page)
    const y = Math.round(box.y + box.height / 2)
    const x = Math.round(box.x + box.width - 5)
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (const fraction of [0.25, 0.5, 0.75]) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: Math.round(x - box.width * fraction), y }] })
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(() => strip.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0)
    await client.detach()
  }
  await input.press('Shift+Tab')
  await expect(last).toBeFocused()
  await expect(last).toBeInViewport({ ratio: 1 })
  await expect(last).not.toHaveCSS('box-shadow', 'none')
  await capture('populated-field', touch ? field : region)

  const editLong = edit(`material: ${longLabel}`)
  await expect(editLong).toHaveAttribute('title', longLabel)
  const longText = editLong.getByText(longLabel, { exact: true })
  await expect(longText).toHaveCSS('text-overflow', 'ellipsis')
  await expect(longText).toHaveCSS('white-space', 'nowrap')
  expect(await longText.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeGreaterThan(0)
  if (touch) await longText.tap()
  else await longText.click()
  await expect(list.getByRole('option')).toHaveText(['Cotton paper', longLabel])
  await expect(input).toBeFocused()
  await expect.poll(geometry).toEqual(initial)
  const long = list.getByRole('option', { name: longLabel })
  await expect(long).toBeVisible()
  expect(await long.evaluate((node) => node.scrollWidth)).toBeLessThanOrEqual(await long.evaluate((node) => node.clientWidth))
  await capture('same-category-popup', page)
  await input.fill('cotton')
  await input.press('Escape')
  await reset.click()
  await expect(list).toBeHidden()
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('')
  await expect(chips).toHaveCount(0)
  await expect(reset).toBeDisabled()
  await expect.poll(geometry).toEqual(initial)
})
