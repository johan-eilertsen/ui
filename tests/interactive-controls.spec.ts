import { openIndex, closeIndex } from './catalog-navigation'
import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const activeRelease = `v${JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version}`

const items = ['popover', 'slider', 'tabs'] as const
const themes = ['Portefølje', 'Nordøy', 'Hysvær', 'Trening'] as const

test('lists each separately installable control with its pinned source', async ({ page, request }) => {
  await page.goto('./')
  for (const item of items) {
    const path = `/r/${activeRelease}/${item}.json`
    const nav = await openIndex(page)
    await expect(nav.locator(`a[href="#${item}"]`)).toBeVisible()
    await closeIndex(page)
    const section = page.locator(`#${item}`)
    await section.getByText('Installasjon og kode').click()
    await expect(section.locator(`a[href="${path}"]`)).toBeVisible()
    const response = await request.get(path)
    expect(response.ok()).toBe(true)
    const payload = await response.json()
    expect(payload.dependencies).toEqual(['@base-ui/react@1.10.0'])
    expect(payload.files.map(({ path }: { path: string }) => path)).toEqual([
      `src/components/ui/${item}.tsx`, 'docs/registry-license.md',
    ])
  }
})

test('opens an anchored non-modal Popover with a composed trigger and restores keyboard focus', async ({ page }) => {
  await page.goto('./#popover')
  const trigger = page.getByRole('button', { name: 'Detaljer' })
  await expect(trigger.locator('button')).toHaveCount(0)
  await trigger.focus()
  await page.keyboard.press('Enter')
  const popup = page.getByRole('dialog', { name: 'Prøvepapir av bomull' })
  await expect(popup).toBeVisible()
  await expect(popup).not.toHaveAttribute('aria-modal', 'true')
  await expect(popup.getByRole('button', { name: 'Ferdig' })).toBeFocused()
  expect(await popup.evaluate((node) => !document.getElementById('root')?.contains(node))).toBe(true)
  await expect(popup).toHaveAttribute('data-side', 'bottom')
  await expect(popup).toHaveAttribute('data-align', 'start')
  const anchor = (await trigger.boundingBox())!
  const box = (await popup.boundingBox())!
  expect(Math.abs(box.x - anchor.x)).toBeLessThan(2)
  expect(box.y).toBeGreaterThan(anchor.y + anchor.height)
  await page.keyboard.press('Escape')
  await expect(popup).toBeHidden()
  await expect(trigger).toBeFocused()
  await trigger.click()
  await popup.getByRole('button', { name: 'Ferdig' }).click()
  await expect(popup).toBeHidden()
  await trigger.click()
  const outside = page.getByRole('button', { name: 'Merk prøve' })
  await outside.click()
  await expect(outside).toHaveAttribute('aria-pressed', 'true')
  await expect(popup).toBeHidden()

  const grain = page.getByRole('button', { name: 'Fiberretning' })
  await grain.focus()
  await page.keyboard.press('Enter')
  const note = page.getByRole('dialog', { name: 'Fiberretning' })
  await expect(note).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(note).toBeHidden()
  await expect(grain).toBeFocused()
})

test('steps a named controlled Slider by a quarter using keys, pointer and touch', async ({ page }, info) => {
  await page.goto('./#slider')
  const section = page.locator('#slider')
  const thumb = section.getByRole('slider', { name: 'Målestokk' })
  await expect(thumb).toHaveAttribute('min', '1')
  await expect(thumb).toHaveAttribute('max', '3')
  await expect(thumb).toHaveAttribute('step', '0.25')
  await expect(thumb).toHaveAttribute('aria-valuenow', '1.5')
  await thumb.focus()
  await page.keyboard.press('ArrowRight')
  await expect(thumb).toHaveAttribute('aria-valuenow', '1.75')
  const value = section.getByLabel('Valgt målestokk')
  await expect(value).toHaveText('1,75×')

  const control = section.locator('[data-slot=slider-control]').first()
  await control.scrollIntoViewIfNeeded()
  const bounds = (await control.boundingBox())!
  const x = (part: number) => Math.round(bounds.x + part * bounds.width)
  const y = Math.round(bounds.y + bounds.height / 2)
  if (info.project.name === 'mobile') {
    const session = await page.context().newCDPSession(page)
    await control.evaluate((node) => node.addEventListener('touchstart', (event) => {
      if (event.isTrusted) (node as HTMLElement).dataset.touched = 'true'
    }, { once: true }))
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x(0.375), y }] })
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x(0.75), y }] })
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(control).toHaveAttribute('data-touched', 'true')
  } else {
    await page.mouse.move(x(0.375), y)
    await page.mouse.down()
    await page.mouse.move(x(0.75), y, { steps: 5 })
    await page.mouse.up()
  }
  await expect(value).toHaveText('2,5×')
  await expect(thumb).toHaveAttribute('aria-valuenow', '2.5')

  const locked = section.getByRole('slider', { name: 'Trykkinnstilling' })
  await expect(locked).toBeDisabled()
  const lockedControl = section.locator('[data-slot=slider-control]').last()
  await lockedControl.click({ position: { x: 5, y: 10 } })
  await expect(locked).toHaveAttribute('aria-valuenow', '2')
})

test('moves tab focus without changing panels or resetting consumer state', async ({ page }) => {
  await page.goto('./#tabs')
  const sample = page.locator('#tabs')
  const sides = sample.getByRole('tablist', { name: 'Trykkside' })
  await expect(sides).toHaveAttribute('data-variant', 'default')
  const front = sides.getByRole('tab', { name: 'Forside' })
  const reverse = sides.getByRole('tab', { name: 'Bakside' })
  await expect(sample.getByRole('tabpanel', { name: 'Forside' })).toBeVisible()
  await front.focus()
  await page.keyboard.press('ArrowRight')
  await expect(reverse).toBeFocused()
  await expect(reverse).toHaveAttribute('aria-selected', 'false')
  await expect(sample.getByRole('tabpanel', { name: 'Forside' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(reverse).toHaveAttribute('aria-selected', 'true')
  await expect(sample.getByRole('tabpanel', { name: 'Bakside' })).toBeVisible()
  await expect(sample.getByRole('tabpanel', { name: 'Forside' })).toBeHidden()

  const finishes = sample.getByRole('tablist', { name: 'Papirfinish' })
  await expect(finishes).toHaveAttribute('data-variant', 'line')
  const matte = finishes.getByRole('tab', { name: 'Matt', exact: true })
  const satin = finishes.getByRole('tab', { name: 'Silkematt' })
  const pin = sample.getByRole('button', { name: 'Fest valget' })
  await pin.click()
  await matte.focus()
  await page.keyboard.press('ArrowRight')
  await expect(satin).toBeFocused()
  await expect(satin).toHaveAttribute('aria-selected', 'false')
  await expect(sample.getByRole('tabpanel', { name: 'Matt', exact: true })).toBeVisible()
  await expect(pin).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Enter')
  await expect(satin).toHaveAttribute('aria-selected', 'true')
  await expect(sample.getByRole('tabpanel', { name: 'Silkematt' })).toBeVisible()
  await expect(pin).toHaveAttribute('aria-pressed', 'false')
})

test('keeps controls in view at 200% text in four themes without resetting state', async ({ page }, info) => {
  await page.setViewportSize(info.project.name === 'mobile' ? { width: 320, height: 680 } : { width: 1280, height: 850 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#slider')
  await page.addStyleTag({ content: 'html { font-size: 200%; }' })
  const thumb = page.getByRole('slider', { name: 'Målestokk' })
  await thumb.focus()
  await page.keyboard.press('ArrowRight')
  await page.getByRole('tab', { name: 'Silkematt' }).click()
  const colors = new Set<string>()
  for (const theme of themes) {
    const choice = page.getByRole('group', { name: 'Velg tema' }).getByRole('button', { name: theme, exact: true })
    await choice.click()
    await expect(choice).toHaveAttribute('aria-pressed', 'true')
    await expect(thumb).toHaveAttribute('aria-valuenow', '1.75')
    await expect(page.getByRole('tabpanel', { name: 'Silkematt' })).toBeVisible()
    const trigger = page.getByRole('button', { name: 'Detaljer' })
    await trigger.click()
    const popup = page.getByRole('dialog', { name: 'Prøvepapir av bomull' })
    await expect(popup).toBeInViewport({ ratio: 0.8 })
    const color = await popup.evaluate((node) => getComputedStyle(node).backgroundColor)
    colors.add(color)
    expect(color).not.toBe('rgba(0, 0, 0, 0)')
    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
    expect(noOverflow).toBe(true)
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
  }
  expect(colors.size).toBe(4)
})
