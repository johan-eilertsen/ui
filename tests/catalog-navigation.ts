import { expect, type Page } from '@playwright/test'

export async function openIndex(page: Page) {
  const trigger = page.getByRole('button', { name: 'Åpne meny', exact: true })
  if (await trigger.isVisible()) await trigger.click()
  const index = page.getByRole('navigation', { name: 'KATALOG' })
  await expect(index).toBeVisible()
  return index
}

export async function closeIndex(page: Page) {
  const close = page.getByRole('button', { name: 'Lukk meny', exact: true })
  if (await close.isVisible()) {
    await close.click()
    await expect(close).toBeHidden()
  }
}
