import assert from 'node:assert/strict'
import { test } from 'node:test'
import { uiViolations } from '../scripts/check-ui.mjs'

const path = 'src/example.tsx'

for (const [label, bad, good, reason, example] of [
  ['foreground', '"text-red-500/[.4]"', '"text-foreground/40"', /local color overrides.*theme/, 'text-foreground/40'],
  ['background', '"sm:hover:bg-[#abc123]"', '"sm:hover:bg-background"', /local color overrides.*theme/, 'sm:hover:bg-background'],
  ['arbitrary property', '"sm:[color:#abc123]"', '"sm:[color:var(--color-foreground)]"', /local color overrides.*theme/, 'sm:[color:var(--color-foreground)]'],
  ['palette opacity', '"bg-blue-600/50"', '"bg-background/50"', /local color overrides.*theme/, 'bg-background/50'],
  ['shared paint with arbitrary opacity', '"bg-primary/[40%]"', '"bg-primary/40"', /local color overrides.*theme/, 'bg-primary/40'],
  ['important palette opacity', '"sm:hover:bg-blue-600/50!"', '"sm:hover:bg-background/50!"', /local color overrides.*theme/, 'sm:hover:bg-background/50!'],
  ['padding', '"p-[13px]"', '"p-4"', /local spacing overrides.*shared spacing/, 'p-4'],
  ['negative margin', '"-mt-[13px]"', '"-mt-4"', /local spacing overrides.*shared spacing/, '-mt-4'],
  ['negative responsive transform', '"sm:hover:-translate-x-[13px]"', '"sm:hover:-translate-x-4"', /local spacing overrides.*shared spacing/, 'sm:hover:-translate-x-4'],
  ['important negative margin', '"sm:-mt-[13px]!"', '"sm:-mt-4!"', /local spacing overrides.*shared spacing/, 'sm:-mt-4!'],
  ['responsive gap', '"grid sm:gap-[17px]"', '"grid sm:gap-4"', /local spacing overrides.*shared spacing/, 'sm:gap-4'],
  ['stack spacing', '"md:space-y-4"', '"md:flex md:flex-col md:gap-4"', /local spacing overrides.*shared spacing/, 'md:flex md:flex-col md:gap-4'],
  ['template width', '{`sm:w-${size}`}', '{wide ? "sm:w-full" : "sm:w-auto"}', /statically checkable.*Tailwind/, 'wide ? "sm:w-full" : "sm:w-auto"'],
  ['concatenated margin', '{"mt-" + size}', '{wide ? "mt-4" : "mt-2"}', /statically checkable.*Tailwind/, 'wide ? "mt-4" : "mt-2"'],
  ['template background', '{`sm:bg-${size}`}', '{wide ? "sm:bg-primary" : "sm:bg-muted"}', /statically checkable.*Tailwind/, 'wide ? "sm:bg-primary" : "sm:bg-muted"'],
  ['unknown expression', '{deriveClasses()}', '{wide ? "w-full" : "w-auto"}', /statically checkable.*Tailwind/, 'wide ? "w-full" : "w-auto"'],
]) test(`gives one usable class diagnostic for ${label}`, () => {
  const source = (classes) => `export function Example({ wide, size }: { wide: boolean; size: number }) {\n  return <div className=${classes} />\n}`
  const findings = uiViolations(path, source(bad))
  assert.equal(findings.length, 1, findings.join('\n'))
  assert.match(findings[0], /^2: /)
  assert.match(findings[0], reason)
  assert.ok(findings[0].includes(`\`${example}\``), findings[0])
  assert.match(findings[0], /Re-run your build\.$/)
  assert.deepEqual(uiViolations(path, source(good)), [])
})

test('keeps class advice valid for CSS and SelectTrigger', () => {
  const css = uiViolations('src/example.css', '\n.example { @apply sm:gap-[17px]; }')
  assert.equal(css.length, 1)
  assert.match(css[0], /^2: .*`sm:gap-4`.*Re-run your build\.$/)
  assert.deepEqual(uiViolations('src/example.css', '.example { @apply sm:gap-4; }'), [])
  for (const bad of ['{deriveClasses()}', '"bg-red-500"', '"p-[13px]"']) {
    const select = uiViolations(path, `<SelectTrigger className=${bad} />`)
    assert.equal(select.length, 1, select.join('\n'))
    assert.match(select[0], /^1: .*SelectTrigger.*`w-full`.*Re-run your build\.$/)
  }
  assert.deepEqual(uiViolations(path, '<SelectTrigger className="w-full" />'), [])
})

for (const [bad, good, advice] of [
  ['sm:[grid-template-columns:17px_1fr]', 'sm:[grid-template-columns:var(--spacing)_1fr]', /keep the template, track count and order.*fixed length.*`var\(--spacing\)`/],
  ['sm:grid-cols-[minmax(17px,1fr)_2fr]', 'sm:grid-cols-[minmax(var(--spacing),1fr)_2fr]', /keep the template, track count and order.*fixed length/],
  ['sm:[background-image:linear-gradient(90deg,red_15%,blue)]', 'sm:[background-image:linear-gradient(90deg,var(--color-primary)_15%,var(--color-background))]', /Keep the gradient layers, direction and stop positions.*replace only the raw colors/],
  ['hover:[box-shadow:0_1px_2px_red]', 'hover:[box-shadow:0_1px_2px_var(--color-foreground)]', /Keep the property.*dimensions, offsets and layers.*replace only the raw paint/],
  ['sm:bg-blue-600/[var(--alpha)]', 'sm:bg-[var(--color-panel-tint)]', /Keep the opacity expression.*replace the raw paint.*combined color and opacity/],
  ['hover:bg-[#00f8]', 'hover:bg-[var(--color-panel-tint)]', /Keep the paint role, variants, opacity.*replace only the raw paint/],
  ['hover:bg-[rgb(0_0_255/.5)]', 'hover:bg-[var(--color-panel-tint)]', /Keep the paint role, variants, opacity.*replace only the raw paint/],
  ['sm:mt-[calc(100%-13px)]', 'sm:mt-[calc(100%-var(--spacing))]', /Keep the property or utility, variants, direction and layout structure.*replace only off-scale lengths/],
]) test(`describes a targeted edit for ${bad}`, () => {
  const finding = uiViolations(path, `<div className="${bad}" />`)
  assert.equal(finding.length, 1, finding.join('\n'))
  assert.match(finding[0], advice)
  assert.match(finding[0], /Re-run your build\.$/)
  assert.deepEqual(uiViolations(path, `<div className="${good}" />`), [])
})
