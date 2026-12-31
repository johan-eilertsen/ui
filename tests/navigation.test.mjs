import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { navbar } from '../standard/navbar.mjs'
import { cssDiagnostics } from '../scripts/ui-style.mjs'

const identity = { mark:'AX', name:'A & X', role:'Print <design>', label:'Studio', lang:'en' }

test('one static navigation source for home, local pages and an outer frame', () => {
  const home = navbar({ ...identity, page:'home' })
  const local = navbar({ ...identity, page:'stock', revision:'a'.repeat(40) })
  const outer = navbar({ ...identity, page:'viewer', home:'https://example.org/' })
  assert.equal(local.css, home.css)
  assert.equal(outer.css, home.css)
  assert.match(local.html, /href="\/" rel="noreferrer" data-lab-revision="a{40}"/)
  assert.match(outer.html, /href="https:\/\/example.org\/"/)
  assert.match(home.html, /A &amp; X/)
  assert.match(home.html, /Print &lt;design&gt;/)
  assert.doesNotMatch(home.html, /<a |<script|<button/)
  assert.throws(() => navbar({ ...identity, page:'studio', home:'//example.org/' }))
  assert.throws(() => navbar({ ...identity, page:'" bad' }))
})

test('the layered portfolio and table styles satisfy semantic CSS checks', async () => {
  for (const file of ['portfolio', 'table-filter']) {
    assert.deepEqual(cssDiagnostics(await readFile(`standard/${file}.css`, 'utf8')), [])
  }
})
