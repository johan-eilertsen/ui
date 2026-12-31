import { expect, test } from '@playwright/test'
import { checkInterface } from '../standard/check-interface.mjs'

for (const width of [320,390,1260]) {
  test(`keeps one complete filter beside actions at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 890 })
    await page.goto('./#selection-filters')
    const group = page.locator('#selection-filters [data-slot="table-filter"]')
    const input = group.getByRole('combobox')
    await expect(input).toBeVisible()
    await checkInterface(page, { filters: 2 })
    await input.fill('Smooth')
    await page.getByRole('option', { name: 'Smooth' }).click()
    await expect(group.getByRole('button', {name:'Edit Smooth'})).toBeVisible()
    await checkInterface(page, { filters: 2 })
    await group.getByRole('button', { name:'Filter actions' }).click()
    await checkInterface(page, { filters: 2 })
    await page.getByRole('menuitem', { name:'Clear selected filters' }).click()
    await expect(group.getByRole('button', {name:'Edit Smooth'})).toHaveCount(0)
    await group.getByRole('button',{name:'Reset'}).click()
    await expect(input).toHaveValue('')
  })
}

test('rejects competing fields, a second modal, split rows and theme drift', async ({ page }) => {
  await page.goto('./#selection-filters')
  const field = page.locator('#selection-filters [data-slot="table-filter"]')
  await expect(field).toBeVisible()
  await expect(field.locator('[data-slot="table-filter-combobox"]')).toHaveAttribute('role','group')
  await expect(field.locator('[data-slot="table-filter-combobox"] [data-slot="combobox-input"]')).toBeVisible()
  for (const [css, failure] of [
    ['[data-slot="table-filter-combobox"]{height:20px!important;min-height:20px!important}', 'filter-row'],
    ['[data-slot="table-filter-overflow"]{height:22px!important}', 'filter-row'],
    ['[data-slot="table-filter-count"]{font-size:2rem!important}', 'status-row'],
    [':root{--background:initial!important}', 'theme-background'],
  ]) {
    const style = await page.addStyleTag({ content: css })
    await expect(checkInterface(page, { filters: 2 })).rejects.toThrow(failure)
    await style.evaluate(el => el.remove())
  }
  await field.evaluate(el => el.insertAdjacentHTML('beforeend','<input role="combobox">'))
  await expect(checkInterface(page, { filters: 2 })).rejects.toThrow('single-combobox')
  await field.evaluate(el => el.lastElementChild?.replaceWith(document.createElement('button')))
  await field.evaluate(el => el.lastElementChild?.setAttribute('aria-haspopup','dialog'))
  await expect(checkInterface(page, { filters: 2 })).rejects.toThrow('competing-filter')
})

test('keeps row search independent of a chip edit or cancellation', async ({ page }) => {
  await page.goto('./#selection-filters')
  const region = page.locator('#selection-filters')
  const input = region.getByRole('combobox')
  const counter = region.locator('[data-slot="table-filter-count"]')
  await expect(counter).toHaveCount(0)
  await input.fill('Textured')
  await page.getByRole('option',{name:'Textured'}).click()
  await input.fill('S')
  await input.press('Tab')
  await expect(counter).toHaveText('1 of 3')
  await region.getByRole('button', {name:'Edit Textured'}).click()
  await input.fill('Sm')
  await input.press('Escape')
  await expect(input).toHaveValue('S')
  await expect(counter).toHaveText('1 of 3')
  await input.fill('')
  await input.press('Tab')
  await region.getByRole('button', {name:'Edit Textured'}).click()
  await input.fill('Smooth')
  await page.getByRole('option', {name:'Smooth'}).click()
  await expect(input).toHaveValue('')
  await expect(counter).toHaveText('1 of 3')
  await expect(region.getByRole('list', {name:'Matching papers'})).toContainText('Clear Vellum')
})
