import { expect, test, type Locator, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const activeRelease = `v${JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version}`

const themes = ['Portefølje', 'Nordøy', 'Hysvær', 'Ink'] as const
const standard = {
  alert: ['alert'],
  'material-card': ['card', 'badge', 'skeleton'],
  'writing-fields': ['label', 'textarea'],
  'proof-actions': ['menu', 'alert-dialog'],
  sheet: ['sheet'],
}

function sample(page: Page, id: keyof typeof standard) {
  return page.locator(`#${id}`)
}

async function expectPortal(page: Page, popup: Locator) {
  await expect(popup).toBeVisible()
  expect(await popup.evaluate((element) => !document.getElementById('root')?.contains(element))).toBe(true)
  const swatch = page.locator('[data-slot=alert-dialog-content], [data-slot=menu-content], [data-slot=sheet-content]').first()
  await expect(popup).toHaveCSS('background-color', await swatch.evaluate((el) => {
    const probe = document.createElement('div')
    probe.className = 'bg-popover'
    el.append(probe)
    const color = getComputedStyle(probe).backgroundColor
    probe.remove()
    return color
  }))
}

test('finds each versioned item from the catalog and its source payload', async ({ page, request }) => {
  await page.goto('./')
  for (const [id, items] of Object.entries(standard)) {
    await expect(page.getByRole('navigation', { name: 'CATALOG INDEX' }).locator(`a[href="#${id}"]`)).toBeVisible()
    const region = page.locator(`#${id}`)
    await region.getByText('Install & code').click()
    for (const item of items) {
      const path = `/r/${activeRelease}/${item}.json`
      await expect(region.locator(`a[href="${path}"]`)).toBeVisible()
      await expect(region.getByText(`npx shadcn@4.24.1 add https://ui.johaneilertsen.no${path}`, { exact: true })).toBeVisible()
      const response = await request.get(path)
      expect(response.ok()).toBe(true)
      expect((await response.json()).files.map((file: { path: string }) => file.path)).toEqual([
        `src/components/ui/${item}.tsx`, 'docs/registry-license.md',
      ])
    }
  }
})

test('preserves live semantics, heading, label and submitted value', async ({ page }) => {
  await page.goto('./#alert')
  const alerts = sample(page, 'alert')
  const quiet = alerts.locator('[data-example=stock]')
  await expect(quiet).toHaveAttribute('role', 'status')
  await expect(quiet).toHaveCSS('padding-inline-start', '0px')
  await alerts.getByRole('button', { name: 'Check stock' }).click()
  await expect(quiet).toHaveText('Twelve sample sheets are ready.')
  await expect(alerts.getByRole('alert')).toHaveCount(1)
  await expect(alerts.locator('[data-slot=alert][aria-live=polite]')).not.toHaveAttribute('role', /.+/)
  await expect(alerts.locator('[data-slot=alert]').filter({ hasText: 'Proof ready to review.' })).not.toHaveAttribute('role', /.+/)
  await alerts.getByRole('button', { name: 'Retry print' }).click()
  await expect(alerts.getByRole('alert')).toHaveText('Retry failed. Reconnect the proof printer.')
  await alerts.getByRole('link', { name: 'Check the sample card' }).click()
  await expect(page).toHaveURL(/#material-card$/)

  const cards = sample(page, 'material-card')
  const heading = cards.getByRole('heading', { level: 3, name: /Hand-pressed cotton paper/ })
  await expect(heading).toBeVisible()
  const inset = cards.locator('[data-slot=card-inset]')
  await expect(inset).toHaveCSS('border-radius', /^(?!0px).+/)
  await cards.getByRole('button', { name: 'Sharp inset' }).click()
  await expect(inset).toHaveCSS('border-radius', '0px')
  await cards.getByRole('button', { name: 'Show loading' }).click()
  await expect(cards.locator('[data-slot=card]')).toHaveAttribute('aria-busy', 'true')
  await expect(cards.locator('[data-slot=skeleton][aria-hidden=true]')).toHaveCount(2)
  await expect(cards.getByRole('status')).toHaveText('Loading material details.')
  await cards.getByRole('button', { name: 'Show loading' }).click()
  await expect(cards.locator('[data-slot=badge]')).toHaveText('Small-batch reference stock')

  const writing = sample(page, 'writing-fields')
  const field = writing.getByRole('textbox', { name: 'Proofing note' })
  await writing.locator('label').click()
  await expect(field).toBeFocused()
  await expect(field).toHaveAccessibleDescription('Use a short note for the next print pass.')
  await field.fill('Adjust the trim line.\nLeave room for registration.')
  await expect(field).toHaveValue('Adjust the trim line.\nLeave room for registration.')
  await writing.getByRole('button', { name: 'Save note' }).click()
  await expect(writing.getByRole('status')).toHaveText('Saved: Adjust the trim line. Leave room for registration.')
})

test('uses portalled menus and dialogs by keyboard and returns focus', async ({ page }) => {
  await page.goto('./#proof-actions')
  const actions = sample(page, 'proof-actions')
  const menu = actions.getByRole('button', { name: 'Options' })
  const confirmation = actions.getByRole('button', { name: 'Discard proof' })
  await menu.focus()
  await page.keyboard.press('ArrowDown')
  const popup = page.getByRole('menu')
  await expectPortal(page, popup)
  await expect(page.getByRole('menuitem', { name: 'Pin proof' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(actions.getByRole('status')).toHaveText('Proof pinned.')
  await expect(menu).toBeFocused()
  await page.keyboard.press('Enter')
  const link = page.getByRole('menuitem', { name: /View the full material/ })
  await expect(link).toHaveAttribute('href', '#material-card')
  await expect(page.getByRole('menuitem', { name: 'Send to printer' })).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await menu.click()
  await link.click()
  await expect(page).toHaveURL(/#material-card$/)
  await expect(popup).toBeHidden()

  await confirmation.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('alertdialog', { name: 'Discard the workshop proof?' })
  await expectPortal(page, dialog)
  await expect(dialog).toHaveAccessibleDescription('The proof will be removed from this sample. This does not change a file.')
  const keep = dialog.getByRole('button', { name: 'Keep proof' })
  await expect(keep).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(confirmation).toBeFocused()
  await expect(actions.getByRole('status')).toHaveText('Proof pinned.')
  await confirmation.click()
  await expect(keep).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(confirmation).toBeFocused()
  await confirmation.click()
  await dialog.getByRole('button', { name: 'Discard', exact: true }).click()
  await expect(confirmation).toBeFocused()
  await expect(actions.getByRole('status')).toHaveText('Proof discarded.')
})

test('reflows all four themes at 200% text and keeps the top sheet scrollable', async ({ page }, info) => {
  await page.setViewportSize(info.project.name === 'mobile' ? { width: 320, height: 430 } : { width: 1280, height: 470 })
  await page.goto('./#sheet')
  await page.addStyleTag({ content: 'html { font-size: 200%; }' })
  const root = page.locator('html')
  const themeGroup = page.getByRole('group', { name: 'Catalog theme' })
  const sheet = sample(page, 'sheet').getByRole('button', { name: 'Checklist' })
  await expect(themeGroup.getByRole('button', { name: themes[0] })).toHaveAttribute('aria-pressed', 'true')
  for (const theme of themes) {
    const choice = themeGroup.getByRole('button', { name: theme })
    await choice.click()
    await expect(choice).toHaveAttribute('aria-pressed', 'true')
    expect(await root.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(await root.evaluate((el) => el.clientWidth))
    const alert = sample(page, 'alert')
    const color = await alert.getByText('Proof ready to review.').evaluate((el) => getComputedStyle(el).color)
    const alertColor = await alert.locator('[data-slot=alert]').filter({ hasText: 'Proof ready to review.' }).evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(alertColor).not.toBe('rgba(0, 0, 0, 0)')
    expect(color).not.toBe(alertColor)
    const actions = sample(page, 'proof-actions')
    const menu = actions.getByRole('button', { name: 'Options' })
    await menu.click()
    await expectPortal(page, page.getByRole('menu'))
    const link = page.getByRole('menuitem', { name: /View the full material/ })
    expect(await link.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.keyboard.press('Escape')
    await expect(menu).toBeFocused()
    const confirmation = actions.getByRole('button', { name: 'Discard proof' })
    await confirmation.click()
    const safe = page.getByRole('button', { name: 'Keep proof' })
    await expect(safe).toBeFocused()
    await safe.click()
    await expect(confirmation).toBeFocused()
    await sheet.click()
    const panel = page.getByRole('dialog', { name: 'Checklist for the next workshop proof' })
    await expectPortal(page, panel)
    const dimensions = await panel.evaluate((el) => ({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight, top: el.getBoundingClientRect().top }))
    expect(dimensions.top).toBe(0)
    expect(dimensions.scrollHeight).toBeGreaterThan(dimensions.clientHeight)
    await panel.getByRole('button', { name: 'Done reading' }).scrollIntoViewIfNeeded()
    expect(await panel.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
    await page.keyboard.press('Escape')
    await expect(sheet).toBeFocused()
    await sheet.click()
    await panel.getByRole('button', { name: 'Close checklist' }).click()
    await expect(sheet).toBeFocused()
  }
})
