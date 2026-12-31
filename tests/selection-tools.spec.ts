import { expect, test } from '@playwright/test'
import { selectionToolsJourney } from './selection-tools-journey.mjs'

test('compares selections across filters, sorting, viewport changes and collections', async ({ page }) => {
  await page.goto('./#selection-comparison')
  await selectionToolsJourney(page, page.getByRole('region', { name: 'Selection comparison', exact: true }))
})

test('keeps text and multiple choices in one searchable field', async ({ page }) => {
  await page.goto('./#selection-filters')
  const sample = page.getByRole('region', { name: 'Selection filters', exact: true })
  const search = sample.getByRole('combobox', { name: 'Find paper' })
  const papers = sample.getByRole('list', { name: 'Matching papers' })
  const finish = (name: string) => page.getByRole('option', { name })
  await search.fill('Ivory')
  await finish('Smooth').click()
  await expect(papers).toContainText('No matching papers.')
  await search.press('ArrowDown')
  await finish('Textured').click()
  await expect(sample.getByRole('button', { name: 'Edit Textured' })).toBeVisible()
  await expect(sample.getByRole('button', { name: 'Edit Smooth' })).toBeVisible()
  await expect(papers).toContainText('Ivory Laid')
  await search.press('ArrowDown')
  await expect(page.getByText('No other finishes.')).toBeVisible()
  await page.keyboard.press('Escape')
  await sample.getByRole('button', { name: 'Reset', exact: true }).press('Space')
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('')
  await expect(papers.getByRole('listitem')).toHaveCount(3)
})
