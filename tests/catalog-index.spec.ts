import { expect, test } from '@playwright/test'

test('scrolls the sticky catalog index independently and reaches the last links by keyboard', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'The index scrolls with the page on mobile')
  await page.setViewportSize({ width: 1280, height: 650 })
  await page.goto('./#list-controls')
  await page.evaluate(() => document.fonts.ready)

  const index = page.locator('.catalog-index')
  const links = index.getByRole('navigation').getByRole('link')
  const lastComponent = links.last()
  const shadcnLink = index.getByRole('link', { name: /shadcn\/ui/ })
  const scrollTop = () => index.evaluate((element) => element.scrollTop)
  const pageTop = await page.evaluate(() => window.scrollY)
  await expect(index).toHaveCSS('position', 'sticky')
  await expect(lastComponent).not.toBeInViewport()

  await index.hover({ position: { x: 12, y: 120 } })
  await page.mouse.wheel(0, 900)
  await expect.poll(scrollTop).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(pageTop)
  await expect(shadcnLink).toBeInViewport({ ratio: 1 })

  await index.evaluate((element) => { element.scrollTop = 0 })
  await links.first().focus()
  const count = await links.count()
  for (let step = 1; step < count; step++) await page.keyboard.press('Tab')
  await expect(lastComponent).toBeFocused()
  await expect(lastComponent).toBeInViewport({ ratio: 1 })
  await expect.poll(scrollTop).toBeGreaterThan(0)
  await page.keyboard.press('Tab')
  await expect(shadcnLink).toBeFocused()
  await expect(shadcnLink).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#selection-comparison$/)
  await expect(lastComponent).toHaveAttribute('aria-current', 'location')
  await expect(page.locator('#selection-comparison').getByRole('heading', { name: 'Selection comparison', exact: true })).toBeInViewport({ ratio: 1 })
})

test('keeps the earlier index links clear of the header at the bottom of the page', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'The index scrolls with the page on mobile')
  await page.setViewportSize({ width: 1280, height: 650 })
  await page.goto('./#selection')
  await page.evaluate(() => document.fonts.ready)

  const index = page.locator('.catalog-index')
  const links = index.getByRole('navigation').getByRole('link')
  const firstComponent = links.first()
  const lastComponent = links.last()
  const isBelowHeader = (link: typeof firstComponent) => link.evaluate((element) =>
    element.getBoundingClientRect().top >= document.querySelector('.site-header')!.getBoundingClientRect().bottom,
  )

  await lastComponent.focus()
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  const pageBottom = await page.evaluate(() => window.scrollY)
  await expect(lastComponent).toBeFocused()
  const count = await links.count()
  for (let step = count - 2; step >= 0; step--) {
    await page.keyboard.press('Shift+Tab')
    await expect(links.nth(step)).toBeFocused()
    await expect(links.nth(step)).toBeInViewport({ ratio: 1 })
    expect(await isBelowHeader(links.nth(step))).toBe(true)
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(pageBottom)

  await lastComponent.focus()
  await index.hover({ position: { x: 12, y: 135 } })
  await page.mouse.wheel(0, -1000)
  await expect.poll(() => index.evaluate((element) => element.scrollTop)).toBe(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(pageBottom)
  await expect(firstComponent).toBeInViewport({ ratio: 1 })
  expect(await isBelowHeader(firstComponent)).toBe(true)
})
