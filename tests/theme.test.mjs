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
