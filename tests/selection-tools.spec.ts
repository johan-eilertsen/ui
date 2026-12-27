import { expect, test } from '@playwright/test'
import { selectionToolsJourney } from './selection-tools-journey.mjs'

test('compares selections across filters, sorting, viewport changes and collections', async ({ page }) => {
  await page.goto('./#selection-comparison')
  await selectionToolsJourney(page, page.getByRole('region', { name: 'Selection comparison', exact: true }))
})

test('uses a separate opt-in filter menu while keeping multiple choices by default', async ({ page }) => {
  await page.goto('./#selection-filters')
  const sample = page.getByRole('region', { name: 'Selection filters', exact: true })
  const search = sample.getByRole('searchbox', { name: 'Find paper' })
  const papers = sample.getByRole('list', { name: 'Matching papers' })
  const filter = sample.getByRole('button', { name: 'Filter', exact: true })
  const finish = (name: string) => page.getByRole('menuitem', { name })
  await search.fill('Ivory')
  await filter.press('Enter')
  await finish('Smooth').press('Enter')
  await expect(papers).toContainText('No matching papers.')
  await filter.press('Enter')
  await finish('Textured').press('Enter')
  await expect(sample.getByRole('button', { name: 'Edit Textured' })).toBeVisible()
  await expect(sample.getByRole('button', { name: 'Edit Smooth' })).toBeVisible()
  await expect(papers).toContainText('Ivory Laid')
  await filter.press('Enter')
  await expect(finish('No other finishes.')).toBeDisabled()
  await page.keyboard.press('Escape')
  await sample.getByRole('button', { name: 'Reset', exact: true }).press('Space')
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('')
  await expect(papers.getByRole('listitem')).toHaveCount(3)
})
