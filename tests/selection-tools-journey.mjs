import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { expect } from '@playwright/test'
import { withInstallBrowser } from './install-browser.mjs'
import { buttonLabelProblems } from '../scripts/check-button-labels.mjs'
import { servePages } from '../scripts/serve-pages.mjs'

async function expectCompactComparison(comparison, minimumWidth) {
  const table = comparison.getByRole('table')
  await expect(table).toHaveAccessibleName(/Valgte oppføringer/)
  await expect(table.getByRole('columnheader')).toHaveCount(2)
  await expect(table.getByRole('rowheader')).not.toHaveCount(0)
  const layout = await table.evaluate((node) => {
    const rect = (cell) => {
      const { x, y, width, bottom } = cell.getBoundingClientRect()
      return { x, y, width, bottom }
    }
    const columns = Array.from(node.querySelectorAll('th[scope="col"]'))
    return {
      table: rect(node),
      columns: columns.map(rect),
      rows: Array.from(node.querySelectorAll('tbody tr'), (row) => {
        const title = row.querySelector('th[scope="row"]')
        const values = Array.from(row.querySelectorAll('td'))
        return {
          title: rect(title),
          values: values.map(rect),
          linked: values.every((cell, index) => title.id && columns[index]?.id &&
            cell.headers.split(/\s+/).includes(title.id) && cell.headers.split(/\s+/).includes(columns[index].id)),
        }
      }),
    }
  })
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1, `Expected ${actual} px to be within 1 px of ${expected} px`)
  for (const [index, column] of layout.columns.entries()) {
    assert.ok(column.width >= minimumWidth, `Column ${index + 1} is only ${column.width} px (minimum ${minimumWidth} px)`)
    close(column.width, layout.table.width / 2)
    close(column.x, layout.table.x + index * layout.table.width / 2)
  }
  for (const { title, values, linked } of layout.rows) {
    assert.equal(values.length, 2)
    close(title.width, layout.table.width)
    close(title.x, layout.table.x)
    for (const [index, value] of values.entries()) {
      assert.ok(value.y >= title.bottom, 'Values must sit below the shared field title')
      close(value.width, layout.columns[index].width)
      close(value.x, layout.columns[index].x)
    }
    assert.ok(linked, 'Each value must reference its row and column headers')
  }
  return layout
}

export async function selectionToolsJourney(page, scope, evidence) {
  const button = (name) => scope.getByRole('button', { name, exact: true })
  const search = scope.getByRole('combobox')
  const comparison = scope.locator('[data-slot="selection-comparison"]')
  const headings = comparison.getByRole('columnheader')
  const choose = (name, id) => button(`Sammenlign ${name} (${id})`)
  const remove = (name, id) => comparison.getByRole('button', { name: `Fjern ${name} (${id}) fra sammenligningen` })

  await expect(search).toHaveCount(1)
  await expect(comparison.getByText('Velg oppføringer du vil sammenligne.')).toBeVisible()
  await choose('Åsrygg', 'A2').press('Space')
  await choose('Åsrygg', 'A1').press('Enter')
  const ordered = [/Åsrygg\s*A2/, /Åsrygg\s*A1/]
  await expect(headings).toHaveText(ordered)
  const cells = (label) => comparison.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) }).getByRole('cell')
  await expect(cells('Trykkfeil')).toHaveText(['Ukjent', '0'])
  await expect(cells('Merknader').first()).toHaveText('Ukjent')
  await expect(comparison).toHaveAccessibleName(/0 skjult/)

  await search.fill('Åsrygg')
  const menu = page.getByRole('listbox')
  await expect(menu.getByRole('option')).toHaveText(['Bomull', 'Pergament', 'Lin'])
  await expect(search).toHaveCount(1)
  await search.press('Enter')
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('Åsrygg')
  await expect(choose('Åsrygg', 'A1')).toHaveAttribute('aria-pressed', 'true')
  await expect(choose('Åsrygg', 'A2')).toHaveCount(0)
  await expect(comparison).toHaveAccessibleName(/1 skjult/)
  await expect(headings).toHaveText(ordered)

  await button('Endre Bomull').press('Enter')
  await expect(menu.getByRole('option')).toHaveText(['Bomull', 'Pergament', 'Lin'])
  await search.fill('Per')
  await expect(menu.getByRole('option')).toHaveText(['Pergament'])
  await search.press('Escape')
  await expect(search).toHaveValue('Åsrygg')
  await expect(button('Endre Bomull')).toBeVisible()
  await button('Endre Bomull').press('Enter')
  await search.fill('Per')
  await menu.getByRole('option', { name: 'Pergament' }).click()
  await expect(search).toHaveValue('Åsrygg')
  await expect(button('Endre Pergament')).toBeVisible()
  await expect(button('Endre Bomull')).toHaveCount(0)
  await expect(choose('Åsrygg', 'A2')).toHaveAttribute('aria-pressed', 'true')
  await expect(choose('Åsrygg', 'A1')).toHaveCount(0)

  await search.press('ArrowDown')
  await menu.getByRole('option', { name: 'Bomull' }).click()
  await expect(button('Endre Pergament')).toHaveCount(0)
  await expect(button('Endre Bomull')).toBeVisible()
  await expect(search).toHaveValue('Åsrygg')
  await button('Fjern Bomull').press('Space')
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('Åsrygg')
  await expect(comparison).toHaveAccessibleName(/0 skjult/)

  await button('Referanse').press('Enter')
  await button('Referanse').press('Enter')
  await expect(scope.getByRole('columnheader', { name: 'Referanse' })).toHaveAttribute('aria-sort', 'descending')
  await expect(headings).toHaveText(ordered)
  await search.fill('A1')
  await search.press('Tab')
  await expect(comparison).toHaveAccessibleName(/1 skjult/)
  await remove('Åsrygg', 'A2').press('Enter')
  await expect(comparison).toBeFocused()
  await expect(headings).toHaveText([/Åsrygg\s*A1/])
  await search.press('ArrowDown')
  await page.keyboard.press('Escape')
  await expect(search).toBeFocused()
  await button('Nullstill').press('Enter')
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('')
  await expect(choose('Åsrygg', 'A2')).toHaveAttribute('aria-pressed', 'false')
  await expect(choose('Åsrygg', 'A1')).toHaveAttribute('aria-pressed', 'true')
  await choose('Skyggeplate', 'A3').press('Space')
  await expect(headings).toHaveText([/Åsrygg\s*A1/, /Skyggeplate\s*A3/])
  if (evidence) await comparison.screenshot({ path: join(evidence, 'comparison-desktop.png') })

  const overflow = (node) => node.scrollWidth - node.clientWidth
  await page.setViewportSize({ width: 390, height: 950 })
  await expect.poll(() => comparison.evaluate(overflow)).toBe(0)
  const phone = await expectCompactComparison(comparison, 145)
  if (evidence) await comparison.screenshot({ path: join(evidence, 'comparison-390.png') })
  await page.setViewportSize({ width: 320, height: 950 })
  const zoom = await page.addStyleTag({ content: 'html { font-size: 200% !important; }' })
  await expect.poll(() => page.locator('html').evaluate(overflow)).toBe(0)
  await expect.poll(() => comparison.evaluate(overflow)).toBe(0)
  const enlarged = await expectCompactComparison(comparison, 120)
  await expect(cells('Merknader').last()).toHaveText('Presisjonsjusteringavboktrykk')
  assert.deepEqual(await buttonLabelProblems(scope.getByRole('button', { name: /^(Filtrer|Nullstill)$/ })), [])
  if (evidence) {
    await comparison.screenshot({ path: join(evidence, 'comparison-320-200.png') })
    await writeFile(join(evidence, 'comparison-layout.json'), `${JSON.stringify({ phone, enlarged }, null, 2)}\n`)
  }
  await choose('Åsrygg', 'A2').press('Space')
  await expect(headings).toHaveCount(3)
  await expect.poll(() => comparison.evaluate(overflow)).toBeGreaterThan(0)
  await expect.poll(() => page.locator('html').evaluate(overflow)).toBe(0)
  await comparison.focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => comparison.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0)

  await zoom.evaluate((node) => node.remove())
  await page.setViewportSize({ width: 1280, height: 950 })
  await search.fill('Åsrygg')
  await search.press('Tab')
  await button('Stasjoner').press('Space')
  await expect(search).toHaveValue('')
  await expect(comparison.getByText('Velg oppføringer du vil sammenligne.')).toBeVisible()
  await expect(choose('Nordbredden', 'A1')).toHaveAttribute('aria-pressed', 'false')
  await expect(choose('Nordbredden', 'A2')).toHaveAttribute('aria-pressed', 'false')
  await choose('Nordbredden', 'A1').press('Space')
  await choose('Nordbredden', 'A2').press('Space')
  await choose('Sørbrygga', 'A3').press('Space')
  await expect(cells('Nedbør')).toHaveText(['0', 'Ukjent', '2,5 mm'])
  await search.fill('A2')
  await search.press('Tab')
  await expect(comparison).toHaveAccessibleName(/2 skjult/)
  await button('Nullstill').press('Space')
  await expect(comparison).toHaveAccessibleName(/0 skjult/)
  await expect(headings).toHaveCount(3)
}

export async function installedSelectionToolsJourney(cwd) {
  const { server, url } = await servePages(0, join(cwd, 'dist'))
  try {
    await withInstallBrowser({ channel: process.env.PLAYWRIGHT_CHROME === '1' ? 'chrome' : undefined }, async (browser) => {
      const page = await browser.newPage({ viewport: { width: 1280, height: 950 } })
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(url)
      const root = page.locator('#root')
      const evidence = process.env.ASSEMBLY_SELECTION_TOOLS_EVIDENCE
      await expect(page.locator('body')).toHaveCSS('padding-inline-start', '12px')
      await expect(page.locator('body')).toHaveCSS('padding-inline-end', '12px')
      await selectionToolsJourney(page, root, evidence && join(evidence, basename(cwd)))
      assert.deepEqual(errors, [])
    })
  } finally {
    await new Promise((done) => server.close(done))
  }
}
