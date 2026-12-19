import assert from 'node:assert/strict'
import { test } from 'node:test'
import { uiViolations } from '../scripts/check-ui.mjs'

const path = 'src/example.tsx'

for (const [label, bad, good, reason, example] of [
  ['foreground', '"text-red-500/[.4]"', '"text-foreground"', /local color overrides.*theme/, 'text-foreground'],
  ['background', '"sm:hover:bg-[#abc123]"', '"sm:hover:bg-background"', /local color overrides.*theme/, 'sm:hover:bg-background'],
  ['arbitrary property', '"sm:[color:#abc123]"', '"sm:[color:var(--color-foreground)]"', /local color overrides.*theme/, 'sm:[color:var(--color-foreground)]'],
  ['background image', '"sm:[background-image:linear-gradient(red,blue)]"', '"sm:[background-image:linear-gradient(var(--color-primary),var(--color-background))]"', /local color overrides.*theme/, 'sm:[background-image:linear-gradient(var(--color-primary),var(--color-background))]'],
  ['padding', '"p-[13px]"', '"p-4"', /local spacing overrides.*shared spacing/, 'p-4'],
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
