import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../scripts/check-assembly.mjs', import.meta.url))
const tailwind = fileURLToPath(new URL('../scripts/assembly-check/node_modules/tailwindcss', import.meta.url))
const buttonPayload = await readFile(new URL('../releases/v0.7.3/button.json', import.meta.url), 'utf8')
const button = 'src/components/ui/button.tsx'
const original = JSON.parse(buttonPayload).files.find((file) => file.path === button).content
const importButton = 'import { Button as Submit } from "@/components/ui/button"\n'
const css = '@import "tailwindcss";\n@theme { --color-surface: #fafafa; }\n@utility catalog-tone { color: var(--color-surface); }\n.local-label { color: var(--color-surface); }\n'

async function fixture(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'assembly-lint-test-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  const put = async (path, value) => {
    const absolute = join(cwd, path)
    await mkdir(dirname(absolute), { recursive: true })
    await writeFile(absolute, typeof value === 'string' ? value : JSON.stringify(value))
  }
  const config = {
    style: 'base-nova', tsx: true, rsc: true, iconLibrary: 'tabler', tailwind: { config: '', css: 'src/theme.css' },
    aliases: { ui: '@/components/ui', components: '@/components', utils: '@/lib/utils' },
    registries: { '@assembly': 'https://example.invalid/r/v0.7.3/{name}.json' },
  }
  await put('package.json', { name: 'assembly-lint-test', type: 'module' })
  await put('components.json', config)
  await put('tsconfig.json', { compilerOptions: { paths: { '@/*': ['./src/*'] } } })
  await put('src/theme.css', css)
  await put('.assembly/v0.7.3/button.json', buttonPayload)
  await put(button, original)
  await put('src/components/ui/assembly-license.md', JSON.parse(buttonPayload).files.find((file) => file.path.endsWith('.md')).content)
  await put('eslint.config.mjs', 'throw new Error("consumer ESLint config ran")\n')
  await mkdir(join(cwd, 'node_modules'))
  await symlink(tailwind, join(cwd, 'node_modules/tailwindcss'), 'dir')
  const run = () => spawnSync(process.execPath, [script, 'button'], { cwd, encoding: 'utf8', timeout: 40_000, env: { ...process.env, ASSEMBLY_LINT_REPORT: run.report } })
  run.report = join(cwd, 'report.json')
  return { put, run, config }
}

function result(run, code, match) {
  const { error, status, stdout, stderr } = run()
  assert.ifError(error)
  assert.equal(status, code, stdout + stderr)
  if (match) assert.match(stderr, match)
  if (code !== 0) assert.doesNotMatch(stdout, /source and UI checks passed/)
  else assert.match(stdout, /source and UI checks passed/)
  return stderr
}

test('real consumer build uses all six upstream rules without weakening or duplicating existing checks', async (t) => {
  const { put, run } = await fixture(t)
  await put('src/app.tsx', `${importButton}export const view = <Submit className="p-4">Save note</Submit>\n`)
  await put(button, `${original}\n`)
  assert.doesNotMatch(result(run, 1, /Assembly source drift/), /shadcn\//)
  await put(button, original)
  await put('src/components/local.tsx', `${importButton}export const view = <Submit className="p-4">Save note</Submit>\n`)
  await put('src/app.tsx', `${importButton}export const view = <Submit size="sm" className="mt-4 w-full">Save note</Submit>\n`)
  result(run, 1, /src\/components\/local\.tsx:.*shadcn\/no-restyle/)
  await put('src/components/local.tsx', 'export const view = <div className="bg-red-500" />\n')
  const existing = result(run, 1, /local color overrides/)
  assert.doesNotMatch(existing, /shadcn\/no-raw-colors|shadcn\/no-restyle/)
  await put('src/components/local.tsx', 'export const view = <div className="gap-4" />\n')
  await put('src/app.tsx', 'export const view = <style>{"body{}"}</style>\n')
  result(run, 1, /shadcn\/no-inline-styles/)
  await put('src/app.tsx', `${importButton}import styles from './proof.module.css'\nexport const View = <Submit className={styles.proof}>Save note</Submit>\nexport const ordinary = <div className="fixed top-0 left-0 z-[1] rounded-huge catalog-tone bg-surface local-label bg-surfac" />\n`)
  await put('src/proof.module.css', '.proof { color: var(--color-surface); }\n')
  const advice = result(run, 0)
  assert.match(advice, /advice:.*shadcn\/require-static-classes/)
  assert.match(advice, /advice:.*shadcn\/no-arbitrary-values.*z-\[1\]/)
  assert.match(advice, /advice:.*shadcn\/no-unknown-classes.*rounded-huge/)
  assert.match(advice, /advice:.*shadcn\/no-raw-colors.*"bg-surfac"/)
  assert.doesNotMatch(advice, /"(?:catalog-tone|bg-surface|local-label)" (?:is|uses|hardcodes)|consumer ESLint config ran/)
  await put('src/app.tsx', 'export const view = <div className="fill-[#abc]" />\n')
  assert.doesNotMatch(result(run, 1, /local color overrides/), /shadcn\//)
  await put('src/app.tsx', `${importButton}const sizing = 'h-auto py-4'; export const view = <Submit className={sizing}>Save note</Submit>\n`)
  assert.match(result(run, 0), /advice:.*shadcn\/no-restyle.*verify the result in the browser/)
  await put('src/app.tsx', `${importButton}export const view = <Submit className="py-4">Save note</Submit>\n`)
  result(run, 1, /shadcn\/no-restyle.*published component props/)
})

test('summarizes only exact local selectors, keeping typos and component overrides visible', async (t) => {
  const { put, run } = await fixture(t)
  await put('src/region.css', '.region-grid, .other:hover { display: grid; } /* .typo */ .card:not(.excluded) { display: block; }\n')
  await put('src/private.module.css', '.private { display: flex; }\n')
  await put('src/app.tsx', `${importButton}import "./region.css"
    export const view = <div className="region-grid other typo excluded private region-grd"><Submit className="region-grid">Save</Submit></div>`)
  await put('assembly.routes.json', [['src/app.tsx']])
  const advice = result(run, 1, /3 Tailwind-unknown occurrences in 1 files match local CSS/)
  assert.match(advice, /no-restyle.*"region-grid"/)
  for (const name of ['typo', 'excluded', 'private', 'region-grd']) assert.match(advice, new RegExp('no-unknown-classes.*"' + name + '"'))
  assert.doesNotMatch(advice, /no-unknown-classes.*"(?:region-grid|other)"/)
})

test('accepts an explicit Tailwind utilities entry without requiring an import', async (t) => {
  const { put, run } = await fixture(t)
  const theme = '@theme { --spacing: 0.25rem; --color-surface: #fafafa; }\n'
  await put('src/app.tsx', 'export const view = <div className="mt-4 w-full bg-surface not-a-real-utility" />\n')
  await put('src/theme.css', `${theme}@tailwind utilities;\n`)
  const advice = result(run, 0, /shadcn\/no-unknown-classes.*"not-a-real-utility"/)
  assert.doesNotMatch(advice, /"(?:mt-4|w-full|bg-surface)"/)
  await put('src/theme.css', `${theme}/* @tailwind utilities; */\n`)
  result(run, 1, /expected a working Tailwind 4 design system/)
})

test('refuses missing Tailwind CSS and refuses to execute consumer JS discovered by Tailwind or cn', async (t) => {
  const { put, run, config } = await fixture(t)
  await put('src/app.tsx', `${importButton}export const view = <Submit className="mt-4">Save note</Submit>\n`)
  await put('components.json', { ...config, tailwind: { css: 'src/missing.css' } })
  result(run, 1, /src\/missing\.css/)
  await put('components.json', config)
  await put('node_modules/cn/package.json', { name: 'cn', version: '99.0.0', exports: { './config': './config.cjs' } })
  await put('node_modules/cn/config.cjs', 'console.warn("consumer cn ran"); module.exports = {};\n')
  await put('node_modules/oxc-parser/package.json', { name: 'oxc-parser', main: 'index.cjs' })
  await put('node_modules/oxc-parser/index.cjs', 'console.warn("consumer parser ran"); module.exports = {};\n')
  assert.doesNotMatch(result(run, 0), /consumer (?:cn|parser) ran/)
  await put('src/extra.css', '@plugin "./plugin.mjs";\n')
  await put('src/theme.css', `${css}@import "./extra.css";\n`)
  await put('src/plugin.mjs', 'console.warn("consumer plugin ran"); export default () => {};\n')
  assert.doesNotMatch(result(run, 1, /Tailwind.*(?:plugin|module)/i), /consumer plugin ran/)
})

test('checks all importing routes and retains raw findings and control CSS', async (t) => {
  const { put, run } = await fixture(t)
  await put('src/one.tsx', 'import "./a.css"; import "@/shared"')
  await put('src/two.tsx', 'import "./b.css"; import "@/shared"')
  await put('src/shared.tsx', 'export const page = <div className="region-grid" />')
  await put('src/a.css', '@import "./region.css";')
  await put('src/region.css', '.region-grid { display: grid; } .panel button { font: inherit; }')
  await put('src/b.css', '[data-slot="button"] { font: inherit; }')
  await put('assembly.routes.json', [['src/one.tsx'], ['src/two.tsx']])
  result(run, 1, /region-grid.*Missing CSS in src\/two.tsx/)
  await put('src/b.css', '@import "./region.css"; [data-slot="button"] { font: inherit; }')
  result(run, 0, /1 Tailwind-unknown/)
  await put('assembly.controls.json', { 'src/region.css': {} })
  result(run, 1, /control CSS.*review .panel button/)
  await put('assembly.controls.json', { 'src/region.css': { '.panel button { font: inherit }': 'Follow the surrounding text.' } })
  result(run, 0)
  const report = JSON.parse(await readFile(run.report, 'utf8'))
  assert.equal(report.findings.length, 1)
  assert.equal(report.findings[0].local, true)
  assert.deepEqual(report.controls.map((item) => item.selector), ['[data-slot="button"]', '.panel button'])
})
