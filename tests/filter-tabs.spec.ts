import { expect, test } from '@playwright/test'

test('browses choices without applying filters and restores the full list', async ({ page }, info) => {
  const touch = info.project.name === 'mobile'
  if (touch) await page.setViewportSize({ width: 320, height: 770 })
  await page.goto('./#filter-combobox')
  const input = page.getByRole('combobox', { name: 'Workshop filters' })
  const popup = page.locator('[data-slot="combobox-content"]')
  const tabs = popup.getByRole('tablist', { name: 'Choice groups' })
  const tab = (name: string) => tabs.getByRole('tab', { name, exact: true })
  const options = popup.getByRole('option')
  await input.click()
  await expect(tabs).toBeVisible({ timeout: 1500 })
  await expect(tab('All')).toHaveAttribute('aria-selected', 'true')
  await expect(options).toHaveCount(9)
  if (touch) {
    expect(await tabs.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true)
    await tab('Stock').tap()
  } else {
    await input.press('Tab')
    await expect(tab('All')).toBeFocused()
    await page.keyboard.press('End')
    await expect(tab('Stock')).toBeFocused()
    await expect(options).toHaveCount(9)
    await page.keyboard.press('Enter')
  }
  await expect(tab('Stock')).toHaveAttribute('aria-selected', 'true')
  await expect(options).toHaveText(['In stock', 'Made to order'])
  await expect(page.locator('#filter-combobox [data-slot=filter-combobox-chip]')).toHaveCount(0)
  await expect(input).toHaveValue('')
  await expect(tab('Stock')).toBeInViewport()
  await tab('All').click()
  await expect(options).toHaveCount(9)
  await tab('Finish').click()
  await input.fill('satin')
  await expect(options).toHaveText(['Satin finish'])
  await input.press('Enter')
  await expect(input).toBeFocused()
  await page.getByRole('button', { name: 'Edit finish: Satin finish' }).click()
  await expect(tabs).toBeHidden()
  await expect(options).toHaveText(['Matte finish', 'Satin finish'])
  await page.getByRole('option', { name: 'Matte finish' }).click()
  await input.click()
  await expect(tab('All')).toHaveAttribute('aria-selected', 'true')
  await expect(options).toHaveCount(8)
  await input.press('Tab')
  await page.keyboard.press('Escape')
  await expect(popup).toBeHidden()
  await expect(input).toBeFocused()
  await input.press('Backspace')
  await expect(page.locator('#filter-combobox [data-marked]')).toHaveText('Matte finish')
  await input.press('Backspace')
  await expect(page.locator('#filter-combobox [data-slot=filter-combobox-chip]')).toHaveCount(0)
  await expect(input).toBeFocused()
})

test('distinguishes the active sort from idle headers, including on hover', async ({ page }) => {
  await page.goto('./#table-controls')
  const headers = page.locator('#table-controls th')
  const sort = headers.filter({ hasText: 'Material' }).getByRole('button')
  for (const name of ['Portefølje', 'Ink', 'Hysvær', 'Nordøy']) {
    await page.getByRole('button', { name, exact: true }).click()
    await headers.filter({ hasText: 'Sheets' }).getByRole('button').click()
    await sort.click()
    await sort.hover()
    await expect(headers.locator('[data-direction="none"]')).toHaveCount(1)
    const active = page.locator('#table-controls th[aria-sort] button')
    await expect(active).toHaveText('Material')
    const appearance = await active.evaluate(element => {
      const style = getComputedStyle(element)
      const canvas = document.createElement('canvas').getContext('2d')!
      function luminance(color: string) {
        canvas.fillStyle = color
        canvas.fillRect(0, 0, 1, 1)
        const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map(value => {
          const n = value / 255
          return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4
        })
        return .2126 * r + .7152 * g + .0722 * b
      }
      const bg = luminance(style.backgroundColor)
      const fg = luminance(style.color)
      return { weight: Number(style.fontWeight), contrast: (Math.max(bg, fg) + .05) / (Math.min(bg, fg) + .05) }
    })
    expect(appearance.contrast).toBeGreaterThanOrEqual(4.5)
    expect(appearance.weight).toBeGreaterThanOrEqual(600)
    await expect(active).toHaveAttribute('data-direction', /^(asc|desc)$/)
  }
})

test('allows keyboard exit from the tab strip without moving to the page header', async ({ page }) => {
  await page.goto('./#filter-combobox')
  const field = page.getByRole('combobox', { name: 'Workshop filters' })
  await field.click()
  await field.press('Tab')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  const selected = page.getByRole('tab', { name: 'Material', exact: true })
  await expect(selected).toHaveAttribute('aria-selected', 'true')
  await expect(selected).toHaveAttribute('aria-controls', (await page.locator('[data-slot=combobox-content] [role=tabpanel]').getAttribute('id'))!)
  await page.keyboard.press('ArrowDown')
  await expect(field).toBeFocused()
  await field.press('Tab')
  await page.keyboard.press('Shift+Tab')
  await expect(field).toBeFocused()
  await field.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(page.locator('#filter-combobox .specimen-source > summary')).toBeFocused()
  await page.locator('#selection-filters').getByRole('combobox').click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await expect(page.locator('[data-slot=combobox-content] [role=tablist]')).toHaveCount(0)
})
