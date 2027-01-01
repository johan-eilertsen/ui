import { expect, test } from '@playwright/test'
import { buttonLabelProblems } from '../scripts/check-button-labels.mjs'

test('sorts every proof before revealing more and keeps native header semantics', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('./#selection')
  const specimen = page.getByRole('region', { name: 'Utvalg', exact: true })
  const scroll = specimen.getByRole('region', { name: 'Prøvetrykk i verkstedet' })
  const table = scroll.getByRole('table', { name: 'Prøvetrykk i verkstedet' })
  const rows = table.locator('tbody tr')
  const printed = table.getByRole('button', { name: 'Trykkdato' })
  const heading = table.getByRole('columnheader', { name: 'Trykkdato' })
  const count = specimen.getByRole('status')

  await expect(rows).toHaveCount(40)
  await expect(rows.first()).toContainText('Fjellalfabet')
  await expect(rows.first().locator('[data-column="copies"]')).toHaveText('0')
  await expect(count).toHaveText('40 av 46 prøvetrykk')
  await expect(table.locator('th[aria-sort]')).toHaveCount(0)

  if (info.project.name === 'mobile') await printed.tap()
  else {
    await scroll.focus()
    await page.keyboard.press('Tab')
    await expect(table.getByRole('button', { name: 'Prøvetrykk' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(printed).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(printed).toBeFocused()
  }
  await expect(heading).toHaveAttribute('aria-sort', 'ascending')
  await expect(heading).toHaveAttribute('data-column', 'printed')
  await expect(rows.first()).toContainText('Foldede skygger')
  await expect(rows.first().locator('[data-column="printed"]')).toHaveText('9. mars 2026')
  await printed.press('Space')
  await expect(heading).toHaveAttribute('aria-sort', 'descending')
  await expect(rows.first()).not.toContainText('Foldede skygger')
  await printed.press('Enter')
  await expect(table.locator('th[aria-sort]')).toHaveCount(0)
  await expect(rows.first()).toContainText('Fjellalfabet')
  await printed.press('Enter')

  const more = specimen.getByRole('button', { name: 'Vis flere' })
  await more.press('Enter')
  await expect(rows).toHaveCount(46)
  await expect(rows.nth(40)).toBeFocused()
  await expect(rows.last()).toContainText('Ikke trykt')
  await expect(count).toHaveText('46 av 46 prøvetrykk')
  await expect(more).toHaveCount(0)
  expect(errors).toEqual([])
})

const themes = [['portfolio', 'Portefølje'], ['nordoy', 'Nordøy'], ['hysvaer', 'Hysvær'], ['training', 'Trening']] as const

for (const [theme, name] of themes) {
  test(`keeps the Selection controls readable in ${name}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Uses a fixed CSS viewport and keyboard for size and theme evidence')
    for (const width of [390, 1440, 320]) {
      await page.setViewportSize({ width, height: 950 })
      await page.goto(`./?viewport=${width}#selection`)
      if (width === 320) await page.addStyleTag({ content: 'html { font-size: 200% !important; }' })
      await page.getByRole('button', { name, exact: true }).click()
      const root = page.locator('html')
      await expect(root).toHaveAttribute('data-theme', theme)
      if (width === 320) await expect(root).toHaveCSS('font-size', '32px')
      await page.evaluate(() => document.fonts.ready)

      const specimen = page.locator('#selection')
      const scroll = specimen.getByRole('region', { name: 'Prøvetrykk i verkstedet' })
      const table = scroll.getByRole('table')
      const buttons = table.getByRole('button')
      await expect(buttons).toHaveCount(3)
      await expect(scroll.locator('caption')).toHaveText('Prøvetrykk i verkstedet')
      await specimen.evaluate((node) => node.scrollIntoView({ block: 'start' }))
      await expect.poll(() => buttonLabelProblems(specimen.getByRole('button'))).toEqual([])

      expect(await root.evaluate((node) => node.scrollWidth)).toBeLessThanOrEqual(width)
      if (width === 320) {
        expect(await scroll.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true)
        await scroll.focus()
        await page.keyboard.press('ArrowRight')
        await expect.poll(() => scroll.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0)
        await scroll.evaluate((node) => node.scrollLeft = 0)
        for (const button of await buttons.all()) {
          await page.keyboard.press('Tab')
          await expect(button).toBeFocused()
          expect(await button.evaluate((node) => {
            const bounds = node.getBoundingClientRect()
            const region = node.closest('[data-slot="selection-scroll"]')!.getBoundingClientRect()
            return bounds.left >= region.left && bounds.right <= region.right
          })).toBe(true)
        }
        await page.keyboard.press('Enter')
        await expect(table.getByRole('columnheader', { name: 'Antall' })).toHaveAttribute('aria-sort', 'descending')
      } else {
        const printed = table.getByRole('button', { name: 'Trykkdato' })
        await printed.focus()
        await page.keyboard.press('Enter')
        await expect(table.getByRole('columnheader', { name: 'Trykkdato' })).toHaveAttribute('aria-sort', 'ascending')
      }
      await page.screenshot({ path: info.outputPath(`${theme}-${width}.png`), animations: 'disabled' })
    }
  })
}
