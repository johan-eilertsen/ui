import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { swiftTheme } from '../scripts/export-theme.mjs'
import { uiViolations } from '../scripts/check-ui.mjs'

test('exports every portfolio role and rejects unknown mappings', async () => {
  const css = await readFile('standard/portfolio.css', 'utf8')
  const swift = swiftTheme(css)
  assert.equal(swift.match(/static let/g).length, css.match(/--[a-z-]+:/g).length)
  assert.match(swift, /static let selected = primary/)
  assert.match(swift, /static let controlHeight = max/)
  assert.throws(() => swiftTheme(css.replace('#eeeee8', 'invalid')), /Unsupported role/)
})

test('rejects independent filter dialogs and a filterable table without a containing group', () => {
  for (const source of ['<Dialog data-slot="filter-dialog" />', '<table data-filterable="true"/>']) {
    assert.ok(uiViolations('src/app.tsx', source).length)
  }
})

test('reviews actual pinned source changes and fails closed on unknown inputs', async () => {
  const { planUpgrade } = await import('../scripts/plan-upgrade.mjs')
  const { changes } = await planUpgrade('v0.15.1', ['interface-standard', 'selection-filters', 'button'])
  assert.ok(changes[0].files.includes('standard/portfolio.css'))
  assert.ok(changes[1].files.includes('src/components/assembly/selection-filters.tsx'))
  assert.equal(changes[2].changed, false)
  assert.ok(changes[1].rollback.endsWith('v0.15.1/selection-filters.json'))
  await assert.rejects(planUpgrade('latest', ['button']), /Unknown source/)
  await assert.rejects(planUpgrade('v0.15.1', ['unregistered']), /Unknown registry item/)
  await assert.rejects(planUpgrade('v0.15.1', []), /Specify/)
})
