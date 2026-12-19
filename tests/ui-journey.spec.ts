import { expect, test, type Page } from '@playwright/test'
import { contrastResults, responseProblems, textLayoutProblems } from '../scripts/check-ui-journey.mjs'

const csp = "default-src 'none'; style-src 'self'; script-src 'self'"
const css = `
  body { margin: 8px; color: #111; background: white; }
  #column { width: 9rem; }
  #column p { margin: 0; }
  .bad-break { overflow-wrap: anywhere; }
  .clip { overflow: hidden; white-space: nowrap; }
  .narrow { width: 1rem; }
  .zero { width: 0; }
  .inline-block { display: inline-block; }
  .a11y-only { position: absolute; overflow: hidden; width: 1px; height: 1px; clip-path: inset(50%); }
  .away { margin-top: 150vh; }
  .faint { color: #aaa; }
  .gradient { background-image: linear-gradient(#fff, #111); }
  .cover { position: absolute; top: 36px; left: 0; width: 100%; height: 40px; background: white; }
  .click-through { pointer-events: none; }
  .scrollbox { height: 18px; overflow: auto; }
  .spacer { height: 3rem; }
  .document-overflow { width: 110vw; height: 1px; }
`

async function fixture(page: Page, body: string, scale = 100) {
  await page.route('**/journey.css', (route) => route.fulfill({ contentType: 'text/css', body: `html { font-size: ${scale}%; }\n${css}` }))
  await page.route('**/journey.js', (route) => route.fulfill({ contentType: 'text/javascript', body: `
    document.querySelector('button')?.addEventListener('click', () => { document.querySelector('[role=status]').hidden = false; });
  ` }))
  await page.route('**/assembly-journey-fixture', (route) => route.fulfill({
    contentType: 'text/html; charset=utf-8', headers: { 'Content-Security-Policy': csp },
    body: `<!doctype html><html lang="nb"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Proof fixture</title><link rel="stylesheet" href="journey.css"><body>${body}<script src="journey.js"></script></html>`,
  }))
  const response = await page.goto('/assembly-journey-fixture')
  expect(response?.headers()['content-security-policy']).toBe(csp)
}

for (const scale of [100, 200]) {
  test(`distinguishes column, clip, document and Norwegian breaks at ${scale}% text`, async ({ page }) => {
    await fixture(page, `<section id="column">
      <p id="outside">Fargeillustrasjonstrykkeklargjøringsprøve</p>
      <p id="clipped" class="clip">Setningen får ikke plass i spalten</p>
      <p id="broken" class="bad-break">Fargeillustrasjonstrykkeklargjøringsprøve</p>
      <p id="approved">Farge&shy;illustrasjon&shy;strykke&shy;klargjørings&shy;prøve</p>
      <p id="explicit">Fargeillustrasjon<wbr>strykkeklart</p>
      <p id="hidden" class="a11y-only">Skjult skjermlesertekst skal ikke telles</p>
    </section><div class="document-overflow"></div>`, scale)
    const problems = await textLayoutProblems(page.locator('#column'))
    expect(problems).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'document-overflow' }),
      expect.objectContaining({ kind: 'column-overflow', target: '#outside' }),
      expect.objectContaining({ kind: 'clipped-text', target: '#clipped' }),
      expect.objectContaining({ kind: 'norwegian-word-break', target: '#broken', severity: 'advice' }),
    ]))
    expect(problems.filter(({ target }) => ['#approved', '#explicit', '#hidden'].includes(target))).toEqual([])
    await fixture(page, '<section id="column"><p>Trykk en prøve</p></section>', scale)
    expect(await textLayoutProblems(page.locator('#column'))).toEqual([])
  })
}

test('uses the enclosing column for inline text without hiding overflow or clipping', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await fixture(page, `<main lang="nb">
    <span role="status">Ingen valgt</span>
    <p id="block">Ingen valgt</p>
    <span id="inline-block" class="inline-block">Ingen valgt</span>
    <div class="narrow"><span><span id="overflow">Ingen valgt</span></span></div>
    <div class="narrow clip"><span id="clip">Ingen valgt</span></div>
    <div class="zero"><span id="zero-inline">Ingen valgt</span></div>
    <p id="zero-block" class="zero">Ingen valgt</p>
    <span id="narrow-inline-block" class="narrow inline-block">Ingen valgt</span>
  </main>`)
  expect(await textLayoutProblems(page.getByRole('status'))).toEqual([])
  for (const id of ['block', 'inline-block']) {
    expect(await textLayoutProblems(page.locator(`#${id}`))).toEqual([])
  }
  for (const id of ['overflow', 'zero-inline', 'zero-block', 'narrow-inline-block']) {
    expect((await textLayoutProblems(page.locator(`#${id}`))).map(({ kind }) => kind)).toEqual(['column-overflow'])
  }
  expect((await textLayoutProblems(page.locator('#clip'))).map(({ kind }) => kind).sort()).toEqual(['clipped-text', 'column-overflow'])
})

test('requires the expected response in the viewport immediately without scrolling', async ({ page }) => {
  for (const [contents, findings] of [
    ['<p role="status" hidden>Prøven er lagret</p>', []],
    ['<p role="status" hidden>Prøven er slettet</p>', ['wrong-text']],
    ['<p role="status" class="away" hidden>Prøven er lagret</p>', ['outside-viewport']],
    ['<div class="scrollbox"><div class="spacer"></div><p role="status" hidden>Prøven er lagret</p></div>', ['clipped-response']],
    ['<p role="status" hidden>Prøven er lagret</p><div class="cover click-through"></div>', ['covered-response']],
    ['<p role="status" hidden>Prøven er lagret</p><div class="cover"></div>', ['covered-response']],
  ] as const) {
    await fixture(page, `<button>Lagre prøve</button>${contents}`)
    const status = page.getByRole('status', { includeHidden: true })
    expect((await responseProblems(status, 'Prøven er lagret')).map(({ kind }) => kind)).toEqual(['hidden-response'])
    await page.getByRole('button', { name: 'Lagre prøve' }).click()
    const state = () => page.evaluate(() => ({
      scrollY, inlineStyle: document.querySelector('.cover')?.getAttribute('style'),
      overlay: getComputedStyle(document.querySelector('.cover') ?? document.body).pointerEvents,
    }))
    const before = await state()
    expect((await responseProblems(status, 'Prøven er lagret')).map(({ kind }) => kind)).toEqual(findings)
    expect(await state()).toEqual(before)
  }
  expect((await responseProblems(page.getByRole('alert'), 'Prøven er lagret')).map(({ kind }) => kind)).toEqual(['missing-response'])
})

test('axe checks contrast on the resulting state with CSP enabled and reports incomplete separately', async ({ page }) => {
  for (const [tone, expected] of [['', 0], ['class="faint"', 1]] as const) {
    await fixture(page, `<main><button>Lagre prøve</button><p role="status" ${tone} hidden>Prøven er lagret</p></main>`)
    const main = page.getByRole('main')
    expect((await contrastResults(main)).violations).toEqual([])
    await page.getByRole('button', { name: 'Lagre prøve' }).click()
    const { violations, incomplete } = await contrastResults(main)
    expect(violations).toHaveLength(expected)
    if (expected) expect(violations[0]).toMatchObject({ id: 'color-contrast', nodes: [expect.objectContaining({ target: expect.any(Array) })] })
    expect(Array.isArray(incomplete)).toBe(true)
  }
  await fixture(page, '<main><p class="gradient">Vurder kontrast i denne flaten</p></main>')
  const { violations, incomplete } = await contrastResults(page.getByRole('main'))
  expect(violations).toEqual([])
  expect(incomplete).toEqual([expect.objectContaining({ id: 'color-contrast' })])
})
