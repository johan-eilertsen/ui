import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assertPublicText } from '../scripts/check-public.mjs'
import { assertSnapshot } from '../scripts/registry.mjs'
import { uiViolations } from '../scripts/check-ui.mjs'

const path = 'src/example.tsx'

test('allows labeled shared controls and shared spacing', () => {
  assert.deepEqual(uiViolations(path, '<div className="grid gap-4"><label>Format</label><Select /></div>'), [])
  assert.deepEqual(uiViolations('src/example.css', '.layout { gap: var(--page-gap); margin: 0 auto; }'), [])
})

test('rejects a native form field and direct behavior imports', () => {
  assert.match(uiViolations(path, '<select><option /></select>').join(' '), /native form field/)
  assert.match(uiViolations(path, 'import { Select } from "@base-ui/react/select"').join(' '), /through components\/ui/)
  assert.match(uiViolations('src/components/ui/extra.tsx', '').join(' '), /unapproved UI primitive/)
})

test('rejects inline, CSS and Tailwind spacing overrides', () => {
  for (const source of [
    '<div style={{ padding: 17 }} />',
    '<div className="flex sm:gap-[17px]" />',
    '<div className="[padding:17px]" />',
    '<div className="space-y-4" />',
  ]) assert.match(uiViolations(path, source).join(' '), /spacing|inline styles/)
  assert.match(uiViolations('src/example.css', '.layout { padding: 17px; }').join(' '), /CSS spacing/)
})

test('reports a modified source against a pinned item', () => {
  assert.doesNotThrow(() => assertSnapshot(Buffer.from('pinned'), Buffer.from('pinned'), 'select.json'))
  assert.throws(() => assertSnapshot(Buffer.from('pinned'), Buffer.from('modified'), 'select.json'), /Release payload drift/)
})

test('accepts expected public links and rejects unapproved links and runtime remnants', () => {
  assert.doesNotThrow(() => assertPublicText('artifact', 'https://ui.shadcn.com/schema/registry.json https://github.com/johan-eilertsen/ui'))
  assert.throws(() => assertPublicText('artifact', 'https://example.invalid/hidden'), /Unapproved URL/)
  assert.throws(() => assertPublicText('artifact', 'https://github.com/example/hidden'), /Unapproved URL/)
  assert.throws(() => assertPublicText('artifact', 'sourceMappingURL=fixture'), /Forbidden artifact content/)
})

test('permits the old origin only in frozen release artifacts', () => {
  const old = 'https://johan-eilertsen.github.io/ui/'
  assert.doesNotThrow(() => assertPublicText('r/v0.1.0/registry.json', old))
  for (const name of ['index.html', 'r/v0.1.1/registry.json', 'r/v0.1.0/other.json']) assert.throws(() => assertPublicText(name, old), /Unapproved URL/)
})
