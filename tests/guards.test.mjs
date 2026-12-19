import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assertCatalogFonts } from '../scripts/catalog-fonts.mjs'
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

test('allows SelectTrigger without a class or with the two shared width layouts', () => {
  for (const source of [
    '<SelectTrigger />',
    '<SelectTrigger className="w-full" />',
    '<SelectTrigger className="w-full min-w-max" />',
    'import { SelectTrigger as Trigger } from "~/primitives/select"; <Trigger className={"w-full min-w-max"} />',
    'import * as UI from "~/primitives/select"; <UI.SelectTrigger className="w-full" />',
  ]) assert.deepEqual(uiViolations(path, source), [], source)
})

test('rejects SelectTrigger spacing and unchecked props in direct and imported forms', () => {
  for (const source of [
    '<SelectTrigger className="px-1" />',
    '<SelectTrigger className="w-full p-0" />',
    '<SelectTrigger className="min-w-max" />',
    '<SelectTrigger className={cls} />',
    '<SelectTrigger className />',
    '<SelectTrigger {...props} />',
    'import { SelectTrigger as Trigger } from "~/primitives/select"; <Trigger className="px-1" />',
    'import { SelectTrigger as Trigger } from "~/primitives/select"; <Trigger {...props} />',
    'import * as UI from "~/primitives/select"; <UI.SelectTrigger className={cls} />',
  ]) assert.match(uiViolations(path, source).join(' '), /SelectTrigger/, source)
  assert.match(uiViolations(path, '<SelectTrigger style={{ padding: 0 }} />').join(' '), /inline styles/)
})

test('rejects SelectTrigger slot selectors while allowing local theme tokens', () => {
  for (const css of [
    '[data-slot="select-trigger"]{padding:0}',
    '@media (width > 1px) { .theme [data-slot = select-trigger]:focus { @apply px-1; } }',
  ]) assert.match(uiViolations('src/example.css', css).join(' '), /SelectTrigger/, css)
  assert.deepEqual(uiViolations('src/example.css', ':root { --input: #777; --ring: #246; } .layout { padding: 0; }'), [])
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

test('permits pinned npm tarballs only in the distributed checker lockfile', () => {
  const name = 'r/v0.9.0/build-check.json'
  const path = 'scripts/assembly-check/package-lock.json'
  const resolved = 'https://registry.npmjs.org/@shadcn/lint/-/lint-0.2.5.tgz'
  const lock = (fields) => JSON.stringify({ packages: { 'node_modules/@shadcn/lint': { version: '0.2.5', resolved, integrity: 'sha512-AAAA', ...fields } } })
  const artifact = (content, other = '') => JSON.stringify({ files: [{ path, content }, { path: 'check.mjs', content: other }] })
  assert.doesNotThrow(() => assertPublicText(name, artifact(lock({}))))
  assert.throws(() => assertPublicText(name, artifact(lock({}), resolved)), /Unapproved URL/)
  assert.throws(() => assertPublicText(name, artifact(lock({ integrity: '' }))), /Unapproved npm package resolution/)
  assert.throws(() => assertPublicText(name, artifact(lock({ resolved: 'https://example.invalid/lint.tgz' }))), /Unapproved npm package resolution/)
})

test('requires the approved embedded font inventory instead of arbitrary URLs', async () => {
  for (const css of ['', '@font-face { src: url(/unknown.woff2); }', '@font-face { src: url(data:font/woff2;base64,AAAA); }']) {
    await assert.rejects(assertCatalogFonts(css), /pinned catalog Latin WOFF2/)
  }
})

test('checks CSS declaration syntax, named themes, scale and fallback values', () => {
  assert.deepEqual(uiViolations('app/colors.css', `
    @font-face { font-family: Proof; font-weight: 300 700; src: url(/proof.woff2); }
    @theme inline { --color-accent: var(--accent); }
    @layer tokens { .region-theme { --_region-gap: 17px; --accent: rgb(12 50 90); } }
    .region-theme .key { gap: var(--_region-gap, calc(var(--spacing)*4)); color: var(--accent); font: var(--key-font); }
    @media (width < 44rem) { .table { min-width: max-content; } }
  `), [])
  for (const [declaration, rule] of [
    ['color: var(--muted, rgb(12 44 55))', /color/], ['background: linear-gradient(var(--primary), red)', /color/],
    ['gap: calc(var(--spacing) * 2 + 1px)', /spacing/], ['width: var(--width, 31px)', /spacing/],
    ['font: 650 14px system-ui', /typography/], ['font-family: var(--font, Arial)', /typography/],
    ['font-weight: calc(200 + 500)', /typography/], ['--_role: #f00', /theme root/],
  ]) assert.match(uiViolations('app/feature.css', `.feature { ${declaration} }`).join(), rule, declaration)
  assert.match(uiViolations('app/feature.css', '.proof { @apply sm:hover:text-rose-500; }').join(), /color/)
})

test('follows class bindings and branches and checks the source of primitives', () => {
  for (const [source, message] of [
    ['const tint = "hover:bg-blue-500"; <div className={cn(tint, enabled && "bg-primary")} />', /color/],
    ['const tokens = { display: "sm:[&>span]:text-[length:17px]" }; <div className={tokens.display} />', /typography/],
    ['<div className={cn({ "sm:[padding:13px]": ready })} />', /spacing/],
    ['<div className={`bg-${tone}-700`} />', /statically checkable/],
    ['<svg><stop stopColor={"rgb(10, 20, 30)"} /></svg>', /semantic color/],
    ['const b = cva("bg-primary", { variants: { theme: { primary: "bg-red-800" } } });', /color/],
    ['const b = cva("bg-primary", { compoundVariants: [{ theme: "bright", class: "bg-white" }] });', /color/],
    ['const b = cva("bg-primary", { compoundVariants: [{ theme: "bright", className: "gap-[8px]" }] });', /spacing/],
  ]) {
    assert.match(uiViolations(path, source).join(), message, source)
    assert.match(uiViolations('src/components/ui/button.tsx', source).join(), message, source)
  }
  assert.deepEqual(uiViolations(path, 'function Filter({className}) { return <div className={cn("root", className)}><Button>Find stock</Button></div> }'), [])
  assert.match(uiViolations(path, 'function Filter({className = "bg-red-500"}) { return <div className={cn("root", className)} /> }').join(), /statically checkable/)
})

test('stops parallel controls without blocking composition, render props or semantics', () => {
  assert.deepEqual(uiViolations(path, `<main><a href="/proof" onClick={log}>Proof</a><details><summary>Options</summary><form onSubmit={save}><label htmlFor="name">Name</label><Input id="name" /></form></details><DialogTrigger render={<Button />}>Edit proof</DialogTrigger></main>`), [])
  for (const source of ['<button>Save</button>', '<dialog />', '<div onKeyDown={submit} />', '<span role="switch" />', 'export function DialogContent() { return <section/> }', 'const Toggle = forwardRef(Render)', 'React.createElement("button")']) assert.notEqual(uiViolations(path, source).length, 0, source)
})

test('blocks sure button defects and advises on bilingual UI copy without judging data', async () => {
  const { uiDiagnostics } = await import('../scripts/check-ui.mjs')
  for (const source of ['<Button>Click here</Button>', '<Button>Klikk her</Button>', '<Button aria-label=" "><IconPlus /></Button>', '<Button><IconPlus aria-hidden="true" /></Button>', '<Button>Save<br />{item}</Button>', '<Button>{item}<br/>Now</Button>', '<Button>{item && <br/>}Now</Button>', '<Button>{"Save\\nproof"}</Button>', '<Button aria-label="Open">Save</Button>']) assert.notEqual(uiDiagnostics(path, source).problems.length, 0, source)
  assert.deepEqual(uiDiagnostics(path, '<Button><span className="sr-only">Lagre</span><IconPlus aria-hidden="true"/></Button>'), { problems: [], advice: [] })
  assert.deepEqual(uiDiagnostics(path, '<Button aria-label="Close">×</Button>'), { problems: [], advice: [] })
  assert.deepEqual(uiDiagnostics(path, 'const unrelated = "Something went wrong"; <Button aria-label="Save proof">Save</Button>'), { problems: [], advice: [] })
  for (const source of ['<Button>OK</Button>', '<a href="#details">Les mer</a>', '<a href="#details">Read more</a>', '<Alert>Noe gikk galt.</Alert>', '<Alert>Something went wrong.</Alert>', '<p>Det er viktig å merke seg at dette er en test.</p>', '<p>Please note that this is closed.</p>', '<Button>This</Button>']) {
    const result = uiDiagnostics(path, source)
    assert.deepEqual(result.problems, [], source)
    assert.match(result.advice.join(), /^1: advice:/, source)
  }
})
