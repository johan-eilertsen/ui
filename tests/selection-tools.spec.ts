import { expect, test } from '@playwright/test'
import { selectionToolsJourney } from './selection-tools-journey.mjs'

test('compares selections across filters, sorting, viewport changes and collections', async ({ page }) => {
  await page.goto('./#selection-comparison')
  await selectionToolsJourney(page, page.getByRole('region', { name: 'Sammenligning', exact: true }))
})

test('keeps text and multiple choices in one searchable field', async ({ page }) => {
  await page.goto('./#selection-filters')
  const sample = page.getByRole('region', { name: 'Tabellfilter', exact: true })
  const search = sample.getByRole('combobox', { name: 'Finn papir' })
  const papers = sample.getByRole('list', { name: 'Papirtreff' })
  const finish = (name: string) => page.getByRole('option', { name })
  await search.fill('Elfenbenshvitt')
  await finish('Glatt').click()
  await expect(papers).toContainText('Ingen papirtyper funnet.')
  await search.press('ArrowDown')
  await finish('Strukturert').click()
  await expect(sample.getByRole('button', { name: 'Endre Strukturert' })).toBeVisible()
  await expect(sample.getByRole('button', { name: 'Endre Glatt' })).toBeVisible()
  await expect(papers).toContainText('Elfenbenshvitt')
  await search.press('ArrowDown')
  await expect(page.getByText('Ingen flere overflater.')).toBeVisible()
  await page.keyboard.press('Escape')
  await sample.getByRole('button', { name: 'Nullstill', exact: true }).press('Space')
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('')
  await expect(papers.getByRole('listitem')).toHaveCount(3)
})
