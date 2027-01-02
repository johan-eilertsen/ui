import { inspect } from './check-public.mjs'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { expect } from '@playwright/test'
import { withInstallBrowser } from '../tests/install-browser.mjs'
import { servePages } from './serve-pages.mjs'
import { selectionJourney } from '../tests/selection-install-journey.mjs'
import { installedSelectionToolsJourney } from '../tests/selection-tools-journey.mjs'

const exec = promisify(execFile)
const release = JSON.parse(await readFile('package.json', 'utf8'))
const current = `v${release.version}`
const typescript6 = '6.0.3'
const typescript7 = release.devDependencies.typescript
const previous = 'v0.1.1'
const baseline = 'v0.2.0'
const choicesBaseline = 'v0.3.0'
const primitives = ['button', 'input', 'dialog', 'csp-provider']
const typedItems = ['combobox', 'select', 'list-controls', 'button']
const standardBaseline = 'v0.4.0'
const standardItems = ['alert', 'card', 'badge', 'label', 'textarea', 'alert-dialog', 'menu', 'sheet', 'skeleton']
const standardClients = new Set(['badge', 'alert-dialog', 'menu', 'sheet'])
const interactiveBaseline = 'v0.5.0'
const interactiveItems = ['popover', 'slider', 'tabs']
const heightsBaseline = 'v0.6.1'
const heightItems = ['select', 'input', 'button', 'textarea', 'combobox']
const selectionTools = ['selection-filters', 'selection-comparison']
const itemGroups = new Map([
  ['note-review', ['table-controls', ...primitives]],
  ['typed-choices', typedItems],
  ['standard-set', ['button', ...standardItems]],
  ['standard-upgrade', [...typedItems, ...standardItems]],
  ['interactive-controls', ['button', ...interactiveItems]],
  ['interactive-upgrade', ['button', ...standardItems, ...interactiveItems]],
  ['control-heights', heightItems],
  ['picker-actions', ['button', 'picker-theme']],
  ['selection-tools', ['selection', ...selectionTools]],
  ['patterns', ['pages','choice-fields','data-table','page-states','fields','explorer','interface-standard']],
])
const itemsFor = (item) => itemGroups.get(item) ?? [item]
const usesTable = (item) => itemsFor(item).includes('table-controls')
const cli = resolve('node_modules/shadcn/dist/index.js')
await inspect()
const root = await mkdtemp(join(tmpdir(), 'assembly-install-'))
const { server, url } = await servePages()
const selectPath = 'app/widgets/primitives/select.tsx'
const listPath = 'app/widgets/assembly/list-controls.tsx'
const tablePath = 'app/widgets/primitives/table-controls.tsx'
const licensePath = 'app/widgets/primitives/assembly-license.md'
const notePath = 'app/features/notes/sample.tsx'
const choicesPath = 'app/features/stock/choices.tsx'
const standardPath = 'app/features/standard/samples.tsx'
const interactivePath = 'app/features/interactive/samples.tsx'
const heightsPath = 'app/features/forms/control-heights.tsx'
const filterPath = 'app/features/stock/filter-combobox.tsx'
const selectionPath = 'app/widgets/assembly/selection.tsx'
const selectionFixturePath = 'app/features/observations/selection.tsx'
const selectionCssPath = 'app/features/observations/selection.css'
const standalones = {
  combobox: ['Combobox, ComboboxInput', '<Combobox items={["Papir"]}><ComboboxInput aria-label="Søk etter lagervarer" /></Combobox>'],
  button: ['Button', '<Button>Save note</Button>'],
  alert: ['Alert, AlertDescription', '<Alert role="status"><AlertDescription>Stock available</AlertDescription></Alert>'],
  card: ['Card, CardHeader, CardTitle, CardDescription, CardContent, CardInset', '<Card><CardHeader><CardTitle as="h1">Stock</CardTitle><CardDescription>Paper</CardDescription></CardHeader><CardContent><CardTitle as="h2">Details</CardTitle><CardInset shape="sharp"><CardTitle as="h3">Weight</CardTitle></CardInset></CardContent></Card>'],
  badge: ['Badge', '<Badge variant="outline" render={<a href="#stock" />}>Stock</Badge>'],
  label: ['Label', '<Label htmlFor="note">Note</Label>'],
  textarea: ['Textarea', '<Textarea id="note" name="note" defaultValue="Paper" rows={3} required />'],
  'alert-dialog': ['AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction', '<AlertDialog><AlertDialogTrigger>Delete</AlertDialogTrigger><AlertDialogContent><AlertDialogTitle>Delete stock?</AlertDialogTitle><AlertDialogDescription>Remove it from the list.</AlertDialogDescription><AlertDialogCancel>Keep</AlertDialogCancel><AlertDialogAction>Delete</AlertDialogAction></AlertDialogContent></AlertDialog>'],
  menu: ['Menu, MenuTrigger, MenuContent, MenuItem', '<Menu><MenuTrigger>Options</MenuTrigger><MenuContent><MenuItem onClick={() => {}}>Pin</MenuItem><MenuItem href="#stock" render={<a />}>Stock</MenuItem></MenuContent></Menu>'],
  sheet: ['Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetClose', '<Sheet><SheetTrigger>Open</SheetTrigger><SheetContent side="top"><SheetHeader><SheetTitle>Stock</SheetTitle><SheetClose aria-label="Close">×</SheetClose></SheetHeader></SheetContent></Sheet>'],
  skeleton: ['Skeleton', '<Skeleton className="h-4 w-1/2" />'],
  popover: ['Popover, PopoverTrigger, PopoverContent', '<Popover><PopoverTrigger>Details</PopoverTrigger><PopoverContent aria-label="Stock">Cotton paper</PopoverContent></Popover>'],
  slider: ['Slider', '<Slider defaultValue={[1.5]} min={1} max={3} step={0.25} getAriaLabel={() => "Scale"} />'],
  tabs: ['Tabs, TabsList, TabsTrigger, TabsContent', '<Tabs defaultValue="stock"><TabsList variant="line" aria-label="Material"><TabsTrigger value="stock">Stock</TabsTrigger></TabsList><TabsContent value="stock">Cotton paper</TabsContent></Tabs>'],
}
const primitivePath = (name) => `app/widgets/primitives/${name}.tsx`
const payloadPath = (version, item) => `.assembly/${version}/${item}.json`
const checkerPaths = [
  'scripts/check-assembly.mjs', 'scripts/check-ui.mjs',
  'scripts/assembly-check/package.json', 'scripts/assembly-check/package-lock.json',
]
const newCheckerPaths = ['scripts/ui-style.mjs', 'scripts/ui-text.mjs', 'scripts/check-button-labels.mjs']
const extraCheckerPaths = ['scripts/check-ui-journey.mjs', 'scripts/assembly-check/shadcn-lint.mjs']
const read = (cwd, path) => readFile(join(cwd, path), 'utf8')
const npm = (cwd, ...args) => exec('npm', args, { cwd })
const address = (version, item) => `${url}r/${version}/${item}.json`
const install = (cwd, ...items) => exec(process.execPath, [cli, 'add', ...items, '--yes', '--overwrite', '--cwd', cwd], { cwd })

async function put(cwd, path, contents) {
  const file = join(cwd, path)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, typeof contents === 'string' ? contents : `${JSON.stringify(contents, null, 2)}\n`)
}

async function selectVersion(cwd, version, item, rsc) {
  await put(cwd, 'components.json', {
    $schema: 'https://ui.shadcn.com/schema.json', style: 'base-nova', rsc, tsx: true,
    tailwind: { config: '', css: 'app/theme.css', baseColor: 'neutral', cssVariables: true, prefix: '' },
    iconLibrary: 'tabler',
    aliases: { components: '~/widgets', utils: '~/shared/cn', ui: '~/widgets/primitives', lib: '~/shared', hooks: '~/hooks' },
    registries: { '@assembly': address(version, '{name}') },
  })
  const items = itemsFor(item)
  for (const name of items) {
    const response = await fetch(address(version, name))
    assert.equal(response.status, 200)
    await put(cwd, payloadPath(version, name), await response.text())
  }
  const manifest = JSON.parse(await read(cwd, 'package.json'))
  manifest.scripts.build = `node scripts/check-assembly.mjs ${items.join(' ')} && tsc --noEmit && ${manifest.scripts.bundle ? 'npm run bundle' : 'vite build'}`
  await put(cwd, 'package.json', manifest)
}

async function build(cwd, version) {
  const { stdout, stderr } = await npm(cwd, 'run', 'build')
  assert.match(stdout, new RegExp(`Assembly ${version.replaceAll('.', '\\.')} source and UI checks passed`))
  assert.match(stdout + stderr, /built in |Done in /)
  const assets = (await read(cwd, 'dist/index.html')).match(/href="(\/assets\/[^\"]+\.css)"/)
  assert.ok(assets)
  assert.match(await read(cwd, `dist${assets[1]}`), /--color-background:#faf6ef/)
  return stderr
}

async function rejectBuild(cwd, path, contents, error) {
  const original = await read(cwd, path).catch((err) => { if (err.code !== 'ENOENT') throw err })
  if (contents === null) await rm(join(cwd, path))
  else await put(cwd, path, contents)
  try {
    await assert.rejects(npm(cwd, 'run', 'build'), (err) => {
      assert.match(err.stderr, error)
      assert.ok(err.stderr.includes(path), err.stderr)
      assert.doesNotMatch(err.stdout, /source and UI checks passed|transforming|built in/)
      return true
    })
  } finally {
    if (original === undefined) await rm(join(cwd, path))
    else await put(cwd, path, original)
  }
}

async function app(cwd, item, version = current) {
  let source
  if (item === 'patterns') {
    source = `import { Checkbox } from '~/widgets/primitives/choice-fields'
import { PageHeader } from '~/widgets/assembly/page-states'
import { ActionBar, AppShell, ExplorerPage, FormPage } from '~/widgets/assembly/pages'
import { ControlGroup } from '~/widgets/assembly/data-table'
import { DatePicker } from '~/widgets/assembly/fields'
import { Gallery } from '~/widgets/assembly/explorer'
import '~/widgets/primitives/portfolio.css'
import '~/widgets/primitives/table-filter.css'
const view = <main><AppShell navigation={<PageHeader title="Workshop" />}>
<ExplorerPage title="Stock" actions={<ActionBar label="Stock actions" more="More" primary={{id:'a',label:'Add',run:()=>{}}} actions={[]} />}>
<FormPage title="Paper" submit="Save" onSubmit={() => {}}><ControlGroup label="Proof"><Checkbox label="Ready" checked onChange={() => {}} /></ControlGroup>
<DatePicker label="Due" value="" onChange={() => {}} />
<Gallery items={[{id:'a',label:'Paper'}]} value="a" label="Prints" empty="No prints" previous="Previous" next="Next" onChange={() => {}} render={item => item.label} /></FormPage></ExplorerPage></AppShell></main>`
  } else if (item === 'interface-standard') {
    source = `import '~/widgets/primitives/portfolio.css'\nimport '~/widgets/primitives/table-filter.css'\nconst view = <main>Sample</main>`
  } else if (item === 'selection-tools') {
    const path = 'app/features/selection/tools.tsx'
    const sample = await readFile('src/components/catalog/selection-tools-sample.tsx', 'utf8')
    await put(cwd, path, sample.replaceAll('@/components/assembly/', '~/widgets/assembly/').replaceAll('@/components/ui/', '~/widgets/primitives/'))
    source = `import { SelectionComparisonSample } from '~/features/selection/tools'\nconst view = <SelectionComparisonSample />`
  } else if (item === 'selection-filters') {
    source = `import { SelectionFilters } from '~/widgets/assembly/selection-filters'\nconst view = <SelectionFilters query="" onQueryChange={() => {}} items={[{ id: 'a', category: 'type', label: 'A' }]} value={[]} onValueChange={() => {}} onReset={() => {}} texts={{ searchLabel: 'Search', reset: 'Reset filters', filter: { label: 'Choices', triggerLabel: 'Filter', emptyText: 'No choices', editLabel: (item) => item.label, removeLabel: (item) => item.label } }} />`
  } else if (item === 'selection-comparison') {
    source = `import { SelectionComparison } from '~/widgets/assembly/selection-comparison'\nconst view = <SelectionComparison rows={[0]} rowKey={(row) => row} rowLabel={() => 'Station'} properties={[{ key: 'value', label: 'Value', cell: (row) => row }]} caption="Compare" empty="Nothing to compare" />`
  } else if (item === 'selection') {
    const sample = await readFile('tests/selection-fixture.tsx', 'utf8')
    await put(cwd, selectionFixturePath, sample.replace('@/components/assembly/', '~/widgets/assembly/').replace('@/components/ui/', '~/widgets/primitives/'))
    await put(cwd, selectionCssPath, await readFile('tests/selection-fixture.css', 'utf8'))
    source = `import { SelectionFixture } from '~/features/observations/selection'\nimport '~/features/observations/selection.css'\nconst view = <SelectionFixture />`
  } else if (usesTable(item)) {
    const sample = await readFile('src/components/catalog/table-sample.tsx', 'utf8')
    await put(cwd, 'app/features/stock/sample.tsx', sample.replace('@/components/ui/table-controls', '~/widgets/primitives/table-controls'))
    source = `import { TableSample } from '~/features/stock/sample'\nconst view = <TableSample />`
    if (item === 'note-review') {
      const notes = await readFile('src/components/catalog/note-sample.tsx', 'utf8')
      await put(cwd, notePath, notes.replaceAll('@/components/ui/', '~/widgets/primitives/'))
      source = `import { TableSample } from '~/features/stock/sample'\nimport { NoteSample } from '~/features/notes/sample'\nimport { CSPProvider } from '~/widgets/primitives/csp-provider'\nconst view = <CSPProvider><TableSample /><NoteSample /></CSPProvider>`
    }
  } else if (item === 'standard-set' || item === 'standard-upgrade' || item === 'interactive-upgrade') {
    const sample = await readFile('src/components/catalog/standard-samples.tsx', 'utf8')
    await put(cwd, standardPath, sample.replaceAll('@/components/ui/', '~/widgets/primitives/'))
    const samples = '<AlertSample /><CardSample /><WritingSample /><ActionsSample /><SheetSample />'
    source = `import { AlertSample, CardSample, WritingSample, ActionsSample, SheetSample } from '~/features/standard/samples'\n`
    if (item === 'standard-upgrade') {
      source += `import { TypedChoicesFixture } from '~/features/stock/choices'\nconst view = <>${samples}<TypedChoicesFixture /></>`
    } else if (item === 'interactive-upgrade') {
      source += `${await interactiveSample(cwd)}\nconst view = <>${samples}<InteractiveSamples /></>`
    } else source += `const view = <>${samples}</>`
  } else if (item === 'interactive-controls') {
    source = `${await interactiveSample(cwd)}\nconst view = <InteractiveSamples />`
  } else if (item === 'control-heights') {
    const sample = (await readFile('tests/control-heights-fixture.tsx', 'utf8'))
      .replaceAll('@/components/ui/', '~/widgets/primitives/').replace('@/lib/utils', '~/shared/cn')
    await put(cwd, heightsPath, sample.replace('size={12}', 'size={12} controlSize="sm"'))
    source = `import { ControlHeightsFixture } from '~/features/forms/control-heights'\nconst view = <ControlHeightsFixture />`
  } else if (item === 'filter-combobox') {
    const sample = await readFile('tests/filter-combobox-fixture.tsx', 'utf8')
    await put(cwd, filterPath, sample.replaceAll('@/components/ui/', '~/widgets/primitives/'))
    source = `import { FilterComboboxFixture } from '~/features/stock/filter-combobox'\nconst view = <FilterComboboxFixture />`
  } else if (Object.hasOwn(standalones, item)) {
    const [names, view] = standalones[item]
    source = `import { ${names} } from '~/widgets/primitives/${item}'\nconst view = ${view}`
  } else if (item === 'typed-choices') {
    const sample = await readFile('tests/typed-choices-fixture.tsx', 'utf8')
    await put(cwd, choicesPath, sample.replaceAll('@/components/ui/', '~/widgets/primitives/').replace('@/components/assembly/', '~/widgets/assembly/'))
    source = `import { TypedChoicesFixture } from '~/features/stock/choices'\nconst view = <TypedChoicesFixture />`
  } else if (item === 'list-controls') {
    source = `import { ListControls } from '~/widgets/assembly/list-controls'\nconst choice = { options: [{ value: 'a', label: 'A' }], value: 'a', onValueChange: () => {} }\nconst view = <ListControls filter={{ ...choice, label: 'Group' }} sort={{ ...choice, label: 'Order' }} />`
  } else {
    source = `import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '~/widgets/primitives/select'\nconst view = <Select defaultValue="a" items={[{ value: 'a', label: 'A' }]}><SelectTrigger aria-label="Option" className="w-full min-w-max"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="a">A</SelectItem></SelectGroup></SelectContent></Select>`
  }
  const manifest = JSON.parse(await read(cwd, 'package.json'))
  const theme = manifest.scripts.bundle ? '' : `import './app/theme.css'\n`
  await put(cwd, 'main.tsx', `import { createRoot } from 'react-dom/client'\n${theme}${source}\ncreateRoot(document.getElementById('root')!).render(view)\n`)
}

async function interactiveSample(cwd) {
  const sample = await readFile('src/components/catalog/control-samples.tsx', 'utf8')
  await put(cwd, interactivePath, sample.replaceAll('@/components/ui/', '~/widgets/primitives/'))
  return `import { PopoverSample, SliderSample, TabsSample } from '~/features/interactive/samples'\nfunction InteractiveSamples() { return <><PopoverSample /><SliderSample /><TabsSample /></> }`
}

async function releasePins(version) {
  if (version === current) return release.dependencies
  const { items } = JSON.parse(await readFile(`releases/${version}/registry.json`, 'utf8'))
  return Object.fromEntries(items.flatMap((item) => item.dependencies ?? []).map((dependency) => {
    const separator = dependency.lastIndexOf('@')
    return [dependency.slice(0, separator), dependency.slice(separator + 1)]
  }))
}

async function fixture(name, version, item, rsc, typescript, esbuild = false, locked = false) {
  const cwd = join(root, name)
  const { react, 'react-dom': reactDom, clsx, 'tailwind-merge': tailwindMerge } = release.dependencies
  const devDependencies = locked ? release.devDependencies : Object.fromEntries(['@types/react', '@types/react-dom', 'tailwindcss', 'tw-animate-css', 'shadcn',
    ...(esbuild ? [] : ['vite', '@vitejs/plugin-react', '@tailwindcss/vite']),
  ].map((dependency) => [dependency, release.devDependencies[dependency]]))
  if (esbuild) Object.assign(devDependencies, { esbuild: '0.28.2', '@tailwindcss/cli': release.devDependencies.tailwindcss })
  const appDependencies = locked ? release.dependencies : { react, 'react-dom': reactDom, clsx, 'tailwind-merge': tailwindMerge }
  if (item === 'standard-set') appDependencies['@tabler/icons-react'] = release.dependencies['@tabler/icons-react']
  await put(cwd, 'package.json', {
    name: locked ? release.name : `assembly-install-${name}`, ...(locked ? { version: release.version } : {}), type: 'module', private: true,
    scripts: esbuild ? { bundle: `esbuild main.tsx --bundle --minify --outfile=dist/assets/index-choices.js && tailwindcss -i app/theme.css -o dist/assets/index-choices.css --minify && node -e "require('node:fs').copyFileSync('index.html','dist/index.html')"` } : {},
    dependencies: appDependencies,
    devDependencies: { ...devDependencies, typescript },
  })
  await put(cwd, '.npmrc', 'save-exact=true\n')
  await put(cwd, 'tsconfig.json', {
    compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, paths: { '~/*': ['./app/*'] }, types: esbuild ? [] : ['vite/client'], skipLibCheck: true, noEmit: true }, include: ['main.tsx', 'app'],
  })
  await put(cwd, 'app/shared/cn.ts', `import { clsx, type ClassValue } from 'clsx'\nimport { twMerge } from 'tailwind-merge'\nexport const cn = (...values: ClassValue[]) => twMerge(clsx(values))\n`)
  await put(cwd, 'app/theme.css', `@import 'tailwindcss';\n@import 'tw-animate-css';\n@import 'shadcn/tailwind.css';\n@theme static { --color-background: #faf6ef; --color-popover: #f9f5ec; --color-foreground: #242424; --color-popover-foreground: #242424; --color-accent: #ececf5; --color-accent-foreground: #222; --color-input: #777; --color-border: #999; --color-ring: #246; --color-muted-foreground: #555; --color-muted: #efebe0; --color-destructive: #a22; --color-card: #fcf9f2; --color-card-foreground: #242424; --color-primary: #246; --color-primary-foreground: white; --color-secondary: #eee0cd; --color-secondary-foreground: #303030; --radius-md: 8px; }\nbody { padding: calc(var(--spacing) * 3); }\n`)
  const stylesheet = esbuild ? '<link rel="stylesheet" href="/assets/index-choices.css">' : ''
  await put(cwd, 'index.html', `<!doctype html><html lang="en"><head><title>Assembly installation</title>${stylesheet}</head><body><div id="root"></div><script type="module" src="${esbuild ? '/assets/index-choices.js' : '/main.tsx'}"></script></body></html>`)
  if (!esbuild) await put(cwd, 'vite.config.mjs', `import tailwind from '@tailwindcss/vite';\nimport react from '@vitejs/plugin-react';\nimport { fileURLToPath } from 'node:url'\nexport default { plugins: [react(), tailwind()], resolve: { alias: { '~': fileURLToPath(new URL('./app', import.meta.url)) } } }\n`)
  await selectVersion(cwd, version, item, rsc)
  if (locked) await put(cwd, 'package-lock.json', await readFile('package-lock.json', 'utf8'))
  await npm(cwd, locked ? 'ci' : 'install', '--strict-peer-deps', '--no-audit', '--no-fund')
  await install(cwd, address(version === previous ? heightsBaseline : version, 'build-check'),
    ...itemsFor(item).map((name) => name === 'select' ? address(version, name) : `@assembly/${name}`))
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  if (usesTable(item)) await npm(cwd, 'install', '--save-exact', '--strict-peer-deps', '--no-fund', `@tanstack/react-table@${release.dependencies['@tanstack/react-table']}`)
  await app(cwd, item, version)
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  assert.equal((await npm(cwd, 'exec', '--', 'tsc', '--version')).stdout.trim(), `Version ${typescript}`)
  assert.equal((await npm(cwd, 'exec', '--prefix', 'scripts/assembly-check', '--', 'tsc', '--version')).stdout.trim(), 'Version 6.0.3')
  const installed = JSON.parse(await read(cwd, 'package.json'))
  const expectedDeps = new Map(Object.entries(appDependencies))
  const pins = await releasePins(version)
  for (const name of itemsFor(item)) {
    const payload = JSON.parse(await read(cwd, payloadPath(version, name)))
    const notice = payload.files.find((file) => file.path === 'docs/registry-license.md').content
    assert.match(notice, /MIT License[\s\S]+Copyright \(c\) 2023 shadcn/)
    assert.equal(await read(cwd, licensePath), notice)
    for (const dependency of payload.dependencies ?? []) {
      const versionSeparator = dependency.lastIndexOf('@')
      const name = dependency.slice(0, versionSeparator)
      const pinned = dependency.slice(versionSeparator + 1)
      assert.equal(pinned, pins[name])
      expectedDeps.set(name, pinned)
    }
    if (standardItems.includes(name) || interactiveItems.includes(name)) {
      const path = primitivePath(name)
      const source = await read(cwd, path)
      assert.match(source, /from ["']~\/shared\/cn["']/)
      const distributed = payload.files.find((file) => file.path === `src/components/ui/${name}.tsx`).content
      const clientEntry = standardClients.has(name) || interactiveItems.includes(name)
      assert.equal(/^['"]use client['"]/.test(distributed), clientEntry, `${name} snapshot directive`)
      if (rsc || !clientEntry) assert.equal(/^['"]use client['"]/.test(source), clientEntry, `${name} installed directive`)
    }
  }
  if (usesTable(item)) expectedDeps.set('@tanstack/react-table', release.dependencies['@tanstack/react-table'])
  assert.deepEqual(installed.dependencies, Object.fromEntries(expectedDeps))
  if (usesTable(item) || itemsFor(item).some((name) => name === 'select' || name === 'list-controls')) {
    const source = await read(cwd, usesTable(item) ? tablePath : selectPath)
    assert.match(source, /from ["']~\/shared\/cn["']/)
    assert.equal(source.startsWith("'use client'"), usesTable(item) && rsc)
  }
  if (item === 'note-review') {
    assert.equal(installed.dependencies['class-variance-authority'], release.dependencies['class-variance-authority'])
    for (const name of ['button', 'input', 'dialog']) {
      assert.match(await read(cwd, primitivePath(name)), /from ["']~\/shared\/cn["']/)
    }
    if (rsc) {
      for (const name of ['dialog', 'csp-provider']) {
        assert.match(await read(cwd, primitivePath(name)), /^['"]use client['"]/)
      }
    }
  }
  if (item === 'typed-choices') {
    const source = await read(cwd, primitivePath('combobox'))
    assert.match(source, /from ["']~\/shared\/cn["']/)
    assert.equal(source.startsWith("'use client'"), rsc)
    assert.match(await read(cwd, selectPath), /^"use client"/)
  }
  await build(cwd, version)
  console.log(`Installed and built ${version}/${item} with rewritten aliases, RSC ${rsc}, TypeScript ${typescript}, ${esbuild ? 'esbuild' : 'Vite'} and local theme.`)
  return cwd
}

async function upgradeAndRollback(cwd) {
  const oldPaths = [...checkerPaths, 'components.json', 'package.json', 'package-lock.json', 'main.tsx', 'app/theme.css', selectPath, listPath, licensePath, `.assembly/${previous}/list-controls.json`]
  const saved = await Promise.all(oldPaths.map(async (path) => [path, await read(cwd, path)]))
  await selectVersion(cwd, current, 'table-controls', false)
  await install(cwd, '@assembly/table-controls', '@assembly/build-check')
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'install', '--save-exact', '--strict-peer-deps', '--no-fund', `@tanstack/react-table@${release.dependencies['@tanstack/react-table']}`)
  await app(cwd, 'table-controls')
  await rm(join(cwd, selectPath))
  await rm(join(cwd, listPath))
  await build(cwd, current)
  await assert.rejects(read(cwd, selectPath), { code: 'ENOENT' })
  await assert.rejects(read(cwd, listPath), { code: 'ENOENT' })
  assert.notEqual(await read(cwd, 'package-lock.json'), saved.find(([path]) => path === 'package-lock.json')[1])
  for (const path of [...newCheckerPaths, ...extraCheckerPaths, tablePath, 'app/features/stock/sample.tsx', `.assembly/${current}/table-controls.json`]) await rm(join(cwd, path))
  for (const [path, contents] of saved) await put(cwd, path, contents)
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, previous)
  for (const [path, contents] of saved) assert.equal(await read(cwd, path), contents)
  await assert.rejects(read(cwd, tablePath), { code: 'ENOENT' })
  console.log(`Upgraded ${previous} to ${current} and rolled back: restored replaced and removed files, configuration, manifest and lockfile.`)
}

async function upgradePrimitivesAndRollback(cwd) {
  const originalPaths = [
    'components.json', 'package.json', 'package-lock.json', 'main.tsx', 'app/theme.css',
    'app/features/stock/sample.tsx', tablePath, licensePath, payloadPath(baseline, 'table-controls'), ...checkerPaths,
  ]
  const added = [...newCheckerPaths, ...extraCheckerPaths, notePath, ...primitives.map(primitivePath), ...itemsFor('note-review').map((item) => payloadPath(current, item))]
  const saved = new Map(await Promise.all(originalPaths.map(async (path) => [path, await read(cwd, path)])))
  await selectVersion(cwd, current, 'note-review', false)
  await install(cwd, '@assembly/build-check', '@assembly/table-controls')
  for (const primitive of primitives) await install(cwd, `@assembly/${primitive}`)
  await app(cwd, 'note-review')
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, current)
  assert.notEqual(await read(cwd, 'package-lock.json'), saved.get('package-lock.json'))
  assert.notEqual(await read(cwd, checkerPaths[0]), saved.get(checkerPaths[0]))
  for (const path of added) await rm(join(cwd, path))
  for (const [path, contents] of saved) await put(cwd, path, contents)
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, baseline)
  for (const [path, contents] of saved) assert.equal(await read(cwd, path), contents)
  for (const path of added) await assert.rejects(read(cwd, path), { code: 'ENOENT' })
  console.log(`Upgraded ${baseline} to ${current} with four individual shadcn adds and restored the original build, source, payloads and locks.`)
}

async function upgradeChoicesAndRollback(cwd) {
  const originalPaths = ['components.json', 'package.json', 'package-lock.json', 'main.tsx',
    selectPath, listPath, licensePath, payloadPath(choicesBaseline, 'list-controls'), ...checkerPaths]
  const added = [...newCheckerPaths, ...extraCheckerPaths, choicesPath, primitivePath('combobox'), primitivePath('button'), ...typedItems.map((item) => payloadPath(current, item))]
  const saved = new Map(await Promise.all(originalPaths.map(async (path) => [path, await read(cwd, path)])))
  await selectVersion(cwd, current, 'typed-choices', false)
  await install(cwd, '@assembly/build-check', '@assembly/list-controls', '@assembly/combobox', '@assembly/button')
  await app(cwd, 'typed-choices')
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, current)
  assert.notEqual(await read(cwd, selectPath), saved.get(selectPath))
  assert.equal(await read(cwd, listPath), saved.get(listPath))
  assert.notEqual(await read(cwd, checkerPaths[0]), saved.get(checkerPaths[0]))
  for (const path of added) await rm(join(cwd, path))
  for (const [path, contents] of saved) await put(cwd, path, contents)
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, choicesBaseline)
  for (const [path, contents] of saved) assert.equal(await read(cwd, path), contents)
  for (const path of added) await assert.rejects(read(cwd, path), { code: 'ENOENT' })
  console.log(`Upgraded ${choicesBaseline} to ${current}, then built after byte-for-byte rollback of source, payloads, configuration and locks.`)
}

async function upgradeStandardAndRollback(cwd) {
  const original = ['components.json', 'package.json', 'package-lock.json', 'main.tsx', 'app/theme.css', choicesPath,
    selectPath, listPath, primitivePath('combobox'), primitivePath('button'), licensePath, ...typedItems.map((item) => payloadPath(standardBaseline, item)), ...checkerPaths]
  const saved = new Map(await Promise.all(original.map(async (path) => [path, await read(cwd, path)])))
  const added = [standardPath, ...standardItems].map((name) => name === standardPath ? name : primitivePath(name))
    .concat(newCheckerPaths, extraCheckerPaths, itemsFor('standard-upgrade').map((name) => payloadPath(current, name)))
  await selectVersion(cwd, current, 'standard-upgrade', false)
  await install(cwd, '@assembly/build-check', ...itemsFor('standard-upgrade').map((name) => `@assembly/${name}`))
  await app(cwd, 'standard-upgrade')
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, current)
  for (const path of [listPath, choicesPath]) assert.equal(await read(cwd, path), saved.get(path), path)
  const lock = JSON.parse(await read(cwd, 'package-lock.json'))
  for (const name of ['@base-ui/react', '@tabler/icons-react']) {
    assert.equal(lock.packages[''].dependencies[name], release.dependencies[name])
    assert.equal(lock.packages[`node_modules/${name}`].version, release.dependencies[name])
  }
  assert.notEqual(await read(cwd, selectPath), saved.get(selectPath))
  for (const path of [licensePath, checkerPaths[0], 'scripts/assembly-check/package-lock.json']) assert.notEqual(await read(cwd, path), saved.get(path))
  for (const path of added) await rm(join(cwd, path))
  for (const [path, contents] of saved) await put(cwd, path, contents)
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, standardBaseline)
  for (const [path, contents] of saved) assert.equal(await read(cwd, path), contents)
  for (const path of added) await assert.rejects(read(cwd, path), { code: 'ENOENT' })
  console.log(`Upgraded ${standardBaseline} to ${current} and restored the full pinned consumer byte for byte.`)
}

async function exerciseStandard(cwd) {
  const { server: preview, url: local } = await servePages(0, join(cwd, 'dist'))
  try {
    await withInstallBrowser({ channel: 'chrome' }, async (browser) => {
      const page = await browser.newPage({ viewport: { width: 320, height: 430 }, reducedMotion: 'reduce' })
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(local)
      const success = page.locator('[data-slot=alert]').filter({ hasText: 'Prøvetrykket er klart.' })
      await success.evaluate((node) => node.classList.add('local-success'))
      await page.addStyleTag({ content: '.local-success { --alert-success-background: #e2f4e5; --alert-success-foreground: #14351c; }' })
      await expect(success).toHaveCSS('background-color', 'rgb(226, 244, 229)')
      await expect(success).toHaveCSS('color', 'rgb(20, 53, 28)')
      await page.locator('label[for=proof-note]').click()
      const field = page.getByRole('textbox', { name: 'Merknad til prøvetrykk' })
      await expect(field).toBeFocused()
      await field.fill('Trim the offcut')
      await page.getByRole('button', { name: 'Lagre' }).click()
      await expect(page.getByText('Lagret · Trim the offcut')).toBeVisible()
      const trigger = page.getByRole('button', { name: 'Forkast nå' })
      await trigger.click()
      const dialog = page.getByRole('alertdialog')
      await expect(dialog.getByRole('button', { name: 'Behold' })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(trigger).toBeFocused()
      assert.deepEqual(errors, [])
    })
  } finally {
    await new Promise((done) => preview.close(done))
  }
  console.log('Installed standard set passed Chrome checks for local alert colors, submitted textarea and safe cancel focus.')
}

async function checkStandardItems() {
  for (let start = 0; start < standardItems.length; start += 3) {
    const results = await Promise.allSettled(standardItems.slice(start, start + 3).map((item) =>
      fixture(`standalone-${item}`, current, item, false, typescript6)))
    const failure = results.find((result) => result.status === 'rejected')
    if (failure) throw failure.reason
  }
  for (const rsc of [false, true]) {
    const cwd = await fixture(rsc ? 'standard-rsc' : 'standard-client', current, 'standard-set', rsc,
      rsc ? typescript6 : typescript7)
    if (!rsc && process.env.PLAYWRIGHT_CHROME === '1') await exerciseStandard(cwd)
    for (const item of standardItems) {
      const path = primitivePath(item)
      await rejectBuild(cwd, path, `${await read(cwd, path)}\nexport const modified = true\n`, /Assembly source drift/)
    }
    const path = payloadPath(current, 'textarea')
    const payload = JSON.parse(await read(cwd, path))
    const extra = { ...payload.files[0], path: 'src/components/ui/unapproved.tsx' }
    await rejectBuild(cwd, path, JSON.stringify({ ...payload, files: [...payload.files, extra] }), /Invalid frozen item inventory/)
    await rejectBuild(cwd, path, JSON.stringify({ ...payload, files: [extra, ...payload.files.slice(1)] }), /Invalid frozen item inventory/)
    await rejectBuild(cwd, 'native.tsx', 'export const field = <textarea />\n', /native form field/)
    await rejectBuild(cwd, 'app/features/standard/local.tsx', 'export const layout = <div className="px-[13px]" />\n', /local spacing overrides/)
    await build(cwd, current)
    console.log(`Standard set, RSC ${rsc}: rejected nine modified primitives, extra and substituted files, native fields and local spacing.`)
  }
  await upgradeStandardAndRollback(await fixture('standard-v040', standardBaseline, 'typed-choices', false, typescript7))
}

async function upgradeInteractiveAndRollback(cwd) {
  const originalItems = itemsFor('standard-set')
  const original = ['components.json', 'package.json', 'package-lock.json', 'main.tsx', 'app/theme.css', standardPath, licensePath,
    ...originalItems.map(primitivePath), ...originalItems.map((name) => payloadPath(interactiveBaseline, name)), ...checkerPaths]
  const saved = new Map(await Promise.all(original.map(async (path) => [path, await read(cwd, path)])))
  const installed = itemsFor('interactive-upgrade')
  const added = [...newCheckerPaths, ...extraCheckerPaths, interactivePath, ...interactiveItems.map(primitivePath), ...installed.map((name) => payloadPath(current, name))]
  await selectVersion(cwd, current, 'interactive-upgrade', false)
  await install(cwd, '@assembly/build-check', ...installed.map((name) => `@assembly/${name}`))
  await app(cwd, 'interactive-upgrade')
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, current)
  for (const path of [standardPath, 'app/theme.css', ...originalItems.filter((item) => !heightItems.includes(item)).map(primitivePath)]) {
    assert.equal(await read(cwd, path), saved.get(path), path)
  }
  for (const path of ['button', 'textarea'].map(primitivePath)) assert.notEqual(await read(cwd, path), saved.get(path), path)
  for (const path of [licensePath, ...checkerPaths.slice(0, 2)]) assert.notEqual(await read(cwd, path), saved.get(path), path)
  for (const path of added) await rm(join(cwd, path))
  for (const [path, contents] of saved) await put(cwd, path, contents)
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, interactiveBaseline)
  for (const [path, contents] of saved) assert.equal(await read(cwd, path), contents, path)
  for (const path of added) await assert.rejects(read(cwd, path), { code: 'ENOENT' })
  console.log(`Upgraded ${interactiveBaseline} to ${current}, preserved existing primitives and rebuilt after byte-for-byte rollback.`)
}

async function exerciseInteractive(cwd) {
  const { server: preview, url: local } = await servePages(0, join(cwd, 'dist'))
  try {
    await withInstallBrowser({ channel: 'chrome' }, async (browser) => {
      const page = await browser.newPage({ reducedMotion: 'no-preference' })
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(local)
      const trigger = page.getByRole('button', { name: 'Detaljer' })
      await trigger.focus()
      await page.keyboard.press('Enter')
      const popup = page.getByRole('dialog', { name: 'Prøvepapir av bomull' })
      await expect(popup).toHaveCSS('transition-property', 'opacity, transform')
      await expect(popup).toHaveCSS('transition-duration', '0.15s')
      await expect(popup).toHaveCSS('background-color', 'rgb(249, 245, 236)')
      await expect(popup).toHaveAttribute('data-side', 'bottom')
      await expect(popup).toHaveCSS('transform-origin', '0px -6px')
      await page.addStyleTag({ content: ':root { --popover-duration: 280ms; --popover-easing: linear; }' })
      await expect(popup).toHaveCSS('transition-duration', '0.28s')
      await expect(popup).toHaveCSS('transition-timing-function', 'linear')
      await page.keyboard.press('Escape')
      await expect(popup).toBeHidden()
      await expect(trigger).toBeFocused()
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await trigger.click()
      await expect(popup).toHaveCSS('transition-duration', '0s')
      await expect(popup).toHaveCSS('transition-property', 'none')
      await page.keyboard.press('Escape')

      const slider = page.getByRole('slider', { name: 'Målestokk' })
      await expect(slider).toHaveAttribute('aria-label', 'Målestokk')
      await expect(slider).toHaveAttribute('aria-labelledby', /.+/)
      await slider.focus()
      await page.keyboard.press('ArrowRight')
      await expect(slider).toHaveAttribute('aria-valuenow', '1.75')
      await expect(page.getByLabel('Valgt målestokk')).toHaveText('1,75×')

      const pin = page.getByRole('button', { name: 'Fest valget' })
      await pin.click()
      await page.getByRole('tab', { name: 'Matt', exact: true }).focus()
      await page.keyboard.press('ArrowRight')
      const satin = page.getByRole('tab', { name: 'Silkematt' })
      await expect(satin).toBeFocused()
      await expect(satin).toHaveAttribute('aria-selected', 'false')
      await expect(pin).toHaveAttribute('aria-pressed', 'true')
      await page.keyboard.press('Enter')
      await expect(page.getByRole('tabpanel', { name: 'Silkematt' })).toBeVisible()
      await expect(pin).toHaveAttribute('aria-pressed', 'false')
      assert.deepEqual(errors, [])
    })
  } finally {
    await new Promise((done) => preview.close(done))
  }
  console.log('Installed controls passed Chrome checks for local popup motion and theme, quarter steps and manual tab activation.')
}

async function checkInteractiveItems() {
  const results = await Promise.allSettled(interactiveItems.map((item) =>
    fixture(`standalone-${item}`, current, item, false, typescript6)))
  const failure = results.find((result) => result.status === 'rejected')
  if (failure) throw failure.reason
  for (const rsc of [false, true]) {
    const cwd = await fixture(rsc ? 'interactive-rsc' : 'interactive-client', current, 'interactive-controls', rsc,
      rsc ? typescript6 : typescript7, !rsc)
    if (process.env.PLAYWRIGHT_CHROME === '1') await exerciseInteractive(cwd)
    for (const item of interactiveItems) {
      const path = primitivePath(item)
      await rejectBuild(cwd, path, `${await read(cwd, path)}\nexport const modified = true\n`, /Assembly source drift/)
    }
    await rejectBuild(cwd, primitivePath('slider'), null, /Assembly source missing/)
    const path = payloadPath(current, 'popover')
    const payload = JSON.parse(await read(cwd, path))
    await rejectBuild(cwd, path, JSON.stringify({ ...payload, files: [...payload.files, payload.files[0]] }), /Invalid frozen item inventory/)
    await rejectBuild(cwd, 'app/features/interactive/local.tsx', 'export const slider = <input type="range" />\n', /native form field/)
    await rejectBuild(cwd, 'app/features/interactive/local.tsx', 'export const layout = <div className="px-[13px]" />\n', /local spacing overrides/)
    await build(cwd, current)
    console.log(`Interactive controls, RSC ${rsc}: seven invalid builds stopped before bundling; restored build passed.`)
  }
  await upgradeInteractiveAndRollback(await fixture('interactive-v050', interactiveBaseline, 'standard-set', false, typescript7))
}

async function exerciseChoices(cwd) {
  const { server: preview, url: local } = await servePages(0, join(cwd, 'dist'))
  try {
    await withInstallBrowser({ channel: 'chrome' }, async (browser) => {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(local)
      await page.getByRole('button', { name: 'Full screen' }).click()
      await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true)
      const part = page.getByRole('combobox', { name: 'Part', exact: true })
      await page.getByRole('button', { name: 'Focus part' }).click()
      await expect(part).toBeFocused()
      await part.fill('w4')
      await expect(page.getByLabel('Text event')).toHaveText('input-change')
      const washer = page.getByRole('option', { name: 'Washer' })
      await expect(washer).toBeVisible()
      assert.ok(await washer.evaluate((option) => document.fullscreenElement.contains(option)))
      await washer.click()
      await expect(part).toHaveValue('Washer')
      await expect(page.getByLabel('Part value')).toHaveText('W4')
      await expect(page.getByLabel('Text event')).toHaveText('item-press')
      await page.getByRole('button', { name: 'Save part' }).click()
      await expect(page.getByLabel('Submitted value')).toHaveText('W4')
      await page.getByRole('button', { name: 'Clear part' }).click()
      await expect(part).toHaveValue('')
      await expect(page.getByLabel('Part value')).toHaveText('None')
      await expect(page.getByLabel('Text event')).toHaveText('clear-press')
      await page.evaluate(() => document.exitFullscreen())
      const lacquer = page.getByRole('combobox', { name: 'Lacquer' })
      await lacquer.fill('gl')
      await expect(page.getByRole('option', { name: 'gloss' })).toBeDisabled()
      await expect(page.getByLabel('Lacquer value')).toHaveText('None')
      await lacquer.fill('sa')
      await page.getByRole('option', { name: 'satin' }).click()
      await expect(page.getByLabel('Lacquer value')).toHaveText('satin')
      await expect(page.getByRole('button', { name: /clear lacquer/i })).toHaveCount(0)
      const batch = page.getByRole('combobox', { name: 'Batch', exact: true })
      await expect(batch).toContainText('First batch')
      await expect(batch.locator('[aria-hidden=true]')).toHaveText('§')
      await batch.click()
      await expect(page.getByRole('listbox')).toHaveAttribute('id', 'batch-options')
      await expect(page.locator('[data-slot=select-content]')).toHaveAttribute('data-side', 'top')
      await page.getByRole('option', { name: 'Second batch' }).click()
      await expect(page.getByLabel('Batch value')).toHaveText('number: 2')
      await batch.click()
      await page.getByRole('option', { name: 'First batch' }).click()
      await expect(page.getByLabel('Batch value')).toHaveText('number: 0')
      await page.getByRole('combobox', { name: 'Default batch' }).click()
      await expect(page.locator('[data-slot=select-content]').filter({ has: page.getByRole('option', { name: 'Default' }) })).toHaveAttribute('data-align-trigger', 'true')
      assert.deepEqual(errors, [])
    })
  } finally {
    await new Promise((done) => preview.close(done))
  }
  console.log('Installed esbuild controls passed Chrome checks for full screen, ref, event reasons, form value, string/null and numeric Select.')
}

async function exerciseHeights(cwd, themed) {
  const { server: preview, url: local } = await servePages(0, join(cwd, 'dist'))
  try {
    await withInstallBrowser({ channel: 'chrome' }, async (browser) => {
      const ids = ['select-default', 'select-small', 'field-default', 'field-small', 'file',
        'button-default', 'button-small', 'button-large', 'button-xs', 'icon-default', 'icon-small', 'icon-large', 'icon-xs',
        'note', 'note-compact']
      const standard = [32, 28, 32, 28, 32, 32, 28, 36, 24, 32, 28, 36, 24, 64, 80]
      const custom = [40, 32, 40, 32, 40, 40, 32, 44, 24, 40, 32, 44, 24, 112, 80]
      const { buttonLabelProblems } = await import(pathToFileURL(join(cwd, 'scripts/check-button-labels.mjs')).href).catch((error) => {
        if (!themed && error.code === 'ERR_MODULE_NOT_FOUND') return {}
        throw error
      })
      for (const width of [390, 1280]) {
        const page = await browser.newPage({ viewport: { width, height: 800 }, hasTouch: width === 390 })
        const errors = []
        page.on('pageerror', (error) => errors.push(error.message))
        await page.goto(local)
        const form = page.getByRole('region', { name: 'Control measurements' })
        await expect(form).toBeVisible()
        const dimensions = (id) => page.locator(`#${id}`).evaluate((element) => {
          const { height, width } = element.getBoundingClientRect()
          return { height, width }
        })
        const heights = async (expected, state) => {
          for (const [index, id] of ids.entries()) {
            const message = `${id}, ${width}px, ${state}`
            if (id.startsWith('icon-')) {
              await expect.poll(() => dimensions(id), { message }).toEqual({ height: expected[index], width: expected[index] })
            } else {
              await expect.poll(async () => (await dimensions(id)).height, { message }).toBe(expected[index])
            }
          }
        }
        await heights(standard, 'standard theme')
        assert.equal((await dimensions('combobox-group')).height, 32)
        if (buttonLabelProblems) assert.deepEqual(await buttonLabelProblems(form.getByRole('button')), [])
        await form.evaluate((element) => element.classList.add('wide-spacing'))
        await heights(standard.map((height) => height * 1.25), 'alternate spacing')
        await form.evaluate((element) => element.classList.replace('wide-spacing', 'comfortable-form'))
        const expected = custom
        assert.equal((await dimensions('combobox-group')).height, themed ? 40 : 32)
        await heights(expected, 'custom theme')
        for (const id of ['button-auto', 'link-auto']) {
          const control = page.locator(`#${id}`)
          await expect(control).toHaveClass(/(?:^|\s)h-auto(?:\s|$)/)
          assert.equal((await control.getAttribute('class')).split(/\s+/).filter((name) => name.startsWith('h-')).length, 1)
          assert.ok((await dimensions(id)).height > expected[7], `${id} fits its content`)
        }
        assert.ok((await dimensions('note-tall')).height > expected[13], 'textarea honors rows beyond the minimum')
        await expect(page.locator('#note')).toHaveCSS('resize', 'vertical')
        await expect(page.locator('#field-small')).toHaveAttribute('size', '12')
        await expect(page.locator('#field-small')).not.toHaveAttribute('controlsize')
        const select = page.getByRole('combobox', { name: 'Material', exact: true })
        await page.reload()
        await page.keyboard.press('Tab')
        await expect(select).toBeFocused()
        await form.evaluate((element) => element.classList.add('comfortable-form'))
        await expect(page.locator('#select-default:focus-visible')).not.toHaveCSS('box-shadow', 'none')
        await page.keyboard.press('Space')
        await expect(page.getByRole('listbox')).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(page.getByRole('listbox')).toBeHidden()
        await expect(select).toBeFocused()
        const field = page.getByLabel('Attachment')
        await field.setInputFiles({ name: 'stock.txt', mimeType: 'text/plain', buffer: Buffer.from('paper') })
        await expect(field).toHaveValue(/stock\.txt$/)
        assert.equal(await field.evaluate((element) => getComputedStyle(element, '::file-selector-button').height), '24px')
        await page.locator('html').evaluate((element) => element.classList.add('large-text'))
        await heights(expected.map((height) => height * 2), '200% text')
        assert.equal((await dimensions('combobox-group')).height, themed ? 80 : 64)
        if (buttonLabelProblems) {
          assert.deepEqual(await buttonLabelProblems(form.getByRole('button')), [])
          const target = page.locator('#dynamic-name')
          await expect(target).toHaveAccessibleName('Lagre korrektur')
          await target.evaluate((element) => element.setAttribute('aria-label', ''))
          assert.match((await buttonLabelProblems(target)).join(' '), /no accessible name/)
        }
        assert.ok(await page.locator('html').evaluate((element) => element.scrollWidth === element.clientWidth), 'no page overflow with custom theme at 200%')
        await form.evaluate((element) => element.classList.remove('comfortable-form'))
        assert.equal((await dimensions('combobox-group')).height, 64)
        assert.ok(await page.locator('html').evaluate((element) => element.scrollWidth === element.clientWidth), 'no page overflow at 200%')
        assert.deepEqual(errors, [])
        await page.close()
      }
    })
  } finally {
    await new Promise((done) => preview.close(done))
  }
  console.log(`Installed controls passed Chrome at 390/1280 px and 200% text (${themed ? 'themed heights' : 'v0.6.1 fallback combobox height'}).`)
}

async function proveQualityRules(cwd) {
  for (const [file, source, error] of [
    ['bad.css', '.proof { color: var(--primary, rgb(1 2 3)); }', /CSS color/],
    ['bad.css', '.proof { font: 600 14px Arial; }', /CSS typography/],
    ['bad.css', '.proof { gap: var(--gap, 13px); }', /CSS spacing/],
    ['bad.tsx', 'export const swatch = <svg fill="#abc" />', /local color attribute/],
    ['bad.tsx', 'export const view = <div className={cn("sm:hover:bg-rose-700")} />', /local color overrides/],
    ['bad.tsx', 'export const view = <div className="font-[600]" />', /local typography overrides/],
    ['bad.tsx', 'export const view = <div className={deriveColor()} />', /statically checkable/],
    ['bad.tsx', 'export const view = <button>Save</button>', /native button/],
    ['bad.tsx', 'export const view = <div role="dialog" />', /role="dialog"/],
    ['bad.tsx', 'export const view = <div onClick={() => {}}>Save</div>', /clickable non-control/],
    ['bad.tsx', 'export const Button = () => <span>Save</span>', /parallel Button/],
    ['bad.tsx', 'export const view = <Button>Klikk her</Button>', /actual action/],
    ['bad.tsx', 'export const view = <Button>Save<br />proof</Button>', /explicit line break/],
    ['bad.tsx', 'export const view = <Button><IconCheck /></Button>', /localized accessible name/],
  ]) await rejectBuild(cwd, `app/features/forms/${file}`, source, error)
  const file = 'app/features/forms/advice.tsx'
  await put(cwd, file, `import { Button } from '~/widgets/primitives/button'\nexport const advice = <><Button>OK</Button><a href="#terms">Read more</a><p>Noe gikk galt.</p></>\n`)
  try {
    const { stderr } = await npm(cwd, 'run', 'build')
    for (const message of ['Name the outcome', 'Name what the link opens', 'Check whether the error']) {
      assert.match(stderr, new RegExp(`${file}:2: advice: ${message}`))
    }
  } finally { await rm(join(cwd, file)) }
}

async function upgradeHeightsAndRollback(cwd) {
  const theme = 'app/theme.css'
  await put(cwd, theme, `${await read(cwd, theme)}
@layer theme {
  .wide-spacing { --spacing: 0.3125rem; }
  .comfortable-form { --control-height-default: 2.5rem; --control-height-sm: 2rem; --control-height-lg: 2.75rem; --textarea-min-height: 7rem; }
  .large-text { --test-text-size: 200%; }
}
html.large-text { font-size: var(--test-text-size); }
`)
  const sources = heightItems.map(primitivePath)
  const original = ['components.json', 'package.json', 'package-lock.json', 'main.tsx', theme, heightsPath, licensePath,
    ...sources, ...checkerPaths, ...heightItems.map((item) => payloadPath(heightsBaseline, item))]
  const saved = new Map(await Promise.all(original.map(async (path) => [path, await read(cwd, path)])))
  await build(cwd, heightsBaseline)
  const chrome = process.env.PLAYWRIGHT_CHROME === '1'
  if (chrome) await exerciseHeights(cwd, false)
  await selectVersion(cwd, current, 'control-heights', false)
  await install(cwd, '@assembly/build-check', ...heightItems.map((item) => `@assembly/${item}`))
  await app(cwd, 'control-heights')
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, current)
  for (const path of ['button', 'combobox'].map(primitivePath)) assert.notEqual(await read(cwd, path), saved.get(path), path)
  for (const path of [theme, licensePath]) assert.equal(await read(cwd, path), saved.get(path), path)
  if (chrome) await exerciseHeights(cwd, true)
  await rejectBuild(cwd, 'app/features/forms/local.css', '.comfortable-form [data-slot="select-trigger"] { height: 2.5rem; }', /do not target the SelectTrigger slot/)
  await rejectBuild(cwd, heightsPath, saved.get(heightsPath).replace('aria-label="Material"', 'aria-label="Material" className="h-10"'), /SelectTrigger.*layout classes/)
  for (const path of sources) await rejectBuild(cwd, path, `${await read(cwd, path)}\nexport const proofDrift = true\n`, /Assembly source drift/)
  await proveQualityRules(cwd)
  await build(cwd, current)
  for (const path of [...newCheckerPaths, ...extraCheckerPaths]) await rm(join(cwd, path))
  for (const item of heightItems) await rm(join(cwd, payloadPath(current, item)))
  for (const [path, contents] of saved) await put(cwd, path, contents)
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, heightsBaseline)
  for (const [path, contents] of saved) assert.equal(await read(cwd, path), contents, path)
  for (const item of heightItems) await assert.rejects(read(cwd, payloadPath(current, item)), { code: 'ENOENT' })
  if (chrome) await exerciseHeights(cwd, false)
  console.log(`Upgraded ${heightsBaseline} to ${current}, rejected selector and source overrides, and rebuilt after byte-for-byte rollback.`)
}

async function upgradeVendorAndRollback(cwd) {
  const old = 'v0.7.0'
  const savedPaths = ['components.json', 'package.json', 'package-lock.json', primitivePath('select'), licensePath,
    ...checkerPaths, ...newCheckerPaths, payloadPath(old, 'select')]
  const saved = new Map(await Promise.all(savedPaths.map(async (path) => [path, await read(cwd, path)])))
  await selectVersion(cwd, current, 'select', false)
  await install(cwd, '@assembly/build-check', '@assembly/select')
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  const original = await readFile(resolve('node_modules/shadcn/dist/tailwind.css'))
  const first = 'app/styles/vendor/shadcn-4.22.1.css'
  const second = 'app/styles/vendor/shadcn-4.24.1.css'
  for (const path of [first, second]) await put(cwd, path, original.toString('utf8'))
  await build(cwd, current)
  await rejectBuild(cwd, first, `${original}\n/* change */\n`, /shadcn CSS source drift/)
  await rejectBuild(cwd, 'app/styles/vendor/sibling.css', '.proof { padding: 13px }', /spacing/)
  await rejectBuild(cwd, 'app/styles/shadcn-4.24.1.css', original.toString('utf8'), /scroll-fade/)
  const link = 'app/styles/vendor/link.css'
  await symlink(join(cwd, first), join(cwd, link))
  try {
    await assert.rejects(npm(cwd, 'run', 'build'), (err) => {
      assert.match(err.stderr, /link\.css: symbolic links/)
      return true
    })
  } finally { await rm(join(cwd, link)) }
  const font = 'app/styles/font-proof.tsx'
  const prefix = 'import { Public_Sans as Font, Newsreader } from "next/font/google"; const a = Font(); const b = Newsreader(); '
  await put(cwd, font, `${prefix}<div className={\`\${a.variable} \${b.variable} font-sans\`} />`)
  await exec(process.execPath, ['scripts/check-assembly.mjs', 'select'], { cwd })
  for (const expression of ['unknown.variable', '\`x-\${a.variable}\`', 'cn(a.variable, "p-[13px]")', '\`\${a.variable} p-[13px]\`']) {
    await put(cwd, font, `${prefix}<div className={${expression}} />`)
    await assert.rejects(exec(process.execPath, ['scripts/check-assembly.mjs', 'select'], { cwd }), (err) => {
      assert.ok(err.stderr.includes(font), err.stderr)
      return true
    })
  }
  await rm(join(cwd, font))
  for (const path of [first, second]) await rm(join(cwd, path))
  for (const path of extraCheckerPaths) await rm(join(cwd, path))
  await rm(join(cwd, payloadPath(current, 'select')))
  for (const [path, contents] of saved) await put(cwd, path, contents)
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, old)
  for (const [path, contents] of saved) assert.equal(await read(cwd, path), contents, path)
  console.log(`Upgraded ${old} to ${current}, verified vendor and font checks, and rebuilt after rollback.`)
}

async function upgradeNestedAndRollback(cwd) {
  const old = 'v0.7.1'
  const savedPaths = ['components.json', 'package.json', 'package-lock.json', primitivePath('select'), licensePath,
    ...checkerPaths, ...newCheckerPaths, payloadPath(old, 'select')]
  const saved = new Map(await Promise.all(savedPaths.map(async (path) => [path, await read(cwd, path)])))
  await selectVersion(cwd, current, 'select', false)
  await install(cwd, '@assembly/build-check', '@assembly/select')
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, current)
  for (const dir of ['out', 'dist', 'coverage', '.next', 'playwright-report', 'test-results']) {
    for (const [file, source, error] of [['page.tsx', 'export const field = <input />', /native form field/], ['local.css', '.proof { padding: 13px; }', /spacing/]]) {
      const path = `src/app/${dir}/${file}`
      await put(cwd, path, source)
      try {
        await assert.rejects(exec(process.execPath, ['scripts/check-assembly.mjs', 'select'], { cwd }), (err) => {
          assert.equal(err.code, 1)
          assert.match(err.stderr, error)
          assert.ok(err.stderr.includes(path))
          return true
        })
      } finally { await rm(join(cwd, path)) }
    }
  }
  for (const path of extraCheckerPaths) await rm(join(cwd, path))
  await rm(join(cwd, payloadPath(current, 'select')))
  for (const [path, contents] of saved) await put(cwd, path, contents)
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, old)
  for (const [path, contents] of saved) assert.equal(await read(cwd, path), contents, path)
  console.log(`Upgraded ${old} to ${current}, checked nested sources and rebuilt after rollback.`)
}

async function upgradeGuidanceAndRollback(cwd, old) {
  const path = 'app/features/forms/guidance.tsx'
  const button = primitivePath('button')
  const savedPaths = ['components.json', 'package.json', 'package-lock.json', button, licensePath,
    ...checkerPaths, ...newCheckerPaths, payloadPath(old, 'button')]
  const saved = new Map(await Promise.all(savedPaths.map(async (path) => [path, await read(cwd, path)])))
  const cases = [
    ['"sm:text-red-500"', '"sm:text-foreground"', /local color overrides/, '`sm:text-foreground`'],
    ['"grid sm:gap-[17px]"', '"grid sm:gap-4"', /local spacing overrides/, '`sm:gap-4`'],
    ['{`sm:w-${size}`}', '{wide ? "sm:w-full" : "sm:w-auto"}', /statically checkable/, '`wide ? "sm:w-full" : "sm:w-auto"`'],
    ['"bg-blue-600/50"', '"bg-background/50"', /local color overrides/, '`bg-background/50`'],
    ['"-mt-[13px]"', '"-mt-4"', /local spacing overrides/, '`-mt-4`'],
    ['"sm:hover:-translate-x-[13px]"', '"sm:hover:-translate-x-4"', /local spacing overrides/, '`sm:hover:-translate-x-4`'],
    ['"sm:[grid-template-columns:17px_1fr]"', '"sm:[grid-template-columns:var(--spacing)_1fr]"', /local spacing overrides/, 'keep the template, track count and order'],
  ]
  const source = (classes) => `export function Example(wide: boolean, size: number) {\n  return <div className=${classes} />\n}\n`
  for (const version of [old, current]) {
    if (version === current) {
      await selectVersion(cwd, current, 'button', false)
      await install(cwd, '@assembly/build-check', '@assembly/button')
      await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
      await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
    }
    for (const [bad, good, rule, example] of cases) {
      await put(cwd, path, source(bad))
      await assert.rejects(npm(cwd, 'run', 'build'), (error) => {
        assert.equal(error.code, 1)
        assert.doesNotMatch(error.stdout, /source and UI checks passed|transforming|built in/)
        const lines = error.stderr.trim().split('\n')
        assert.equal(lines.length, 1, error.stderr)
        assert.ok(lines[0].startsWith(`${path}:2: `), error.stderr)
        assert.match(lines[0], rule)
        if (version === current) {
          assert.ok(lines[0].includes(example), error.stderr)
          assert.match(lines[0], /Re-run your build\.$/)
        }
        console.log(`${version}: ${lines[0]}`)
        return true
      })
      await put(cwd, path, source(good))
      await build(cwd, version)
    }
    if (version === old) assert.equal(await read(cwd, button), saved.get(button))
    else assert.match(await read(cwd, button), /media: /)
    await rejectBuild(cwd, button, `${saved.get(button)}\n`, /Assembly source drift/)
  }
  await rm(join(cwd, path))
  for (const file of extraCheckerPaths) await rm(join(cwd, file))
  await rm(join(cwd, payloadPath(current, 'button')))
  for (const [path, contents] of saved) await put(cwd, path, contents)
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, old)
  await rejectBuild(cwd, path, source(cases[0][0]), /local color overrides/)
  for (const [path, contents] of saved) assert.equal(await read(cwd, path), contents, path)
  console.log(`Upgraded ${old} to ${current}, checked class guidance and source drift in both, and rebuilt after byte-for-byte rollback.`)
}

async function exerciseFilterCombobox(cwd) {
  const { server: preview, url: local } = await servePages(0, join(cwd, 'dist'))
  try {
    await withInstallBrowser({ channel: 'chrome' }, async (browser) => {
      const page = await browser.newPage({ viewport: { width: 390, height: 600 } })
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(local)
      const input = page.getByRole('combobox', { name: 'Filtrer lager' })
      const list = page.getByRole('listbox')
      const status = page.locator('p[role=status]')
      const preset = page.getByRole('button', { name: 'Bruk lagret filter' })
      await input.click()
      const tabs = page.getByRole('tablist', { name: 'Grupper' })
      await tabs.getByRole('tab', { name: 'Overflate' }).click()
      await expect(list.getByRole('option')).toHaveText(['Silkematt'])
      await expect(status).toHaveText('Ingen filtre')
      await tabs.getByRole('tab', { name: 'Alle' }).click()
      await expect(list.getByRole('option')).toHaveCount(4)
      await input.press('Escape')
      await preset.click()
      await expect(input).toBeFocused()
      await expect(input).toHaveValue('a')
      await expect(status).toHaveText('11, 21')
      await expect(list.getByRole('option')).toHaveText(['Kartong', 'Papir'])
      await list.getByRole('option', { name: 'Kartong' }).click()
      await expect(status).toHaveText('12, 21')
      await expect(list).toBeHidden()
      await expect(input).toHaveValue('')
      const edit = page.getByRole('button', { name: 'Endre Kartong' })
      await expect(edit).toHaveAttribute('title', 'Kartong')
      await edit.getByText('Kartong', { exact: true }).click()
      await expect(list.getByRole('option')).toHaveText(['Lin', 'Kartong', 'Papir'])
      await page.locator('body').click({ position: { x: 2, y: 2 } })
      await expect(list).toBeHidden()
      await expect(edit).toHaveAttribute('aria-expanded', 'false')
      await page.getByRole('button', { name: 'Fjern Kartong' }).click()
      await expect(input).toBeFocused()
      await expect(status).toHaveText('21')
      await expect(input).toHaveCSS('font-size', '16px')
      await input.press('Backspace')
      await expect(page.locator('[data-marked]')).toHaveText('Silkematt')
      await expect(status).toHaveText('21')
      await input.press('Backspace')
      await expect(input).toBeFocused()
      await expect(status).toHaveText('Ingen filtre')
      await expect(list).toBeHidden()
      assert.deepEqual(errors, [])
    })
  } finally {
    await new Promise((done) => preview.close(done))
  }
}

async function checkFilterCombobox(cwd, rsc) {
  const path = primitivePath('filter-combobox')
  const installed = await read(cwd, path)
  const snapshotPath = payloadPath(current, 'filter-combobox')
  const snapshot = JSON.parse(await read(cwd, snapshotPath))
  for (const dependency of ['button', 'combobox', 'tabs']) {
    assert.match(installed, new RegExp(`from ['"]~/widgets/primitives/${dependency}['"]`))
    assert.match(await read(cwd, primitivePath(dependency)), /from ["']~\/shared\/cn["']/)
  }
  assert.equal(/^['"]use client['"]/.test(installed), rsc)
  if (process.env.PLAYWRIGHT_CHROME === '1') await exerciseFilterCombobox(cwd)
  for (const name of ['filter-combobox', 'combobox', 'button', 'tabs']) {
    const source = primitivePath(name)
    await rejectBuild(cwd, source, `${await read(cwd, source)}\nexport const changed = true\n`, /Assembly source drift/)
  }
  await rejectBuild(cwd, snapshotPath, JSON.stringify({ ...snapshot, files: snapshot.files.slice(1) }), /Invalid frozen item inventory/)
  await rejectBuild(cwd, 'app/features/stock/local.tsx', 'export const field = <input />\n', /native form field/)
  await rejectBuild(cwd, 'app/features/stock/local.tsx', 'export const layout = <div className="px-[13px]" />\n', /local spacing overrides/)
  await build(cwd, current)
  console.log(`FilterCombobox, RSC ${rsc}: verified aliases, all four pinned sources, and seven invalid builds stopped before bundling.`)
}

async function upgradeFilterComboboxAndRollback(cwd, old) {
  const original = ['components.json', 'package.json', 'package-lock.json', 'main.tsx', 'app/theme.css',
    primitivePath('combobox'), licensePath, ...checkerPaths, ...newCheckerPaths, payloadPath(old, 'combobox')]
  const saved = new Map(await Promise.all(original.map(async (path) => [path, await read(cwd, path)])))
  await selectVersion(cwd, current, 'filter-combobox', false)
  await install(cwd, '@assembly/build-check', '@assembly/filter-combobox')
  await app(cwd, 'filter-combobox')
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  const withoutClientDirective = (source) => source.replace(/^["']use client["'];?\n\n?/, '')
  const previousCombobox = withoutClientDirective(saved.get(primitivePath('combobox')))
  const upgradedCombobox = previousCombobox.replace(
    'text-sm outline-none placeholder:text-muted-foreground',
    'text-base/5 md:not-any-pointer-coarse:text-sm outline-none placeholder:text-sm placeholder:text-muted-foreground',
  )
  assert.notEqual(upgradedCombobox, previousCombobox)
  assert.equal(withoutClientDirective(await read(cwd, primitivePath('combobox'))), upgradedCombobox)
  await build(cwd, current)
  await checkFilterCombobox(cwd, false)
  const added = [...extraCheckerPaths, filterPath, primitivePath('filter-combobox'), primitivePath('tabs'), primitivePath('button'), payloadPath(current, 'filter-combobox')]
  for (const path of added) await rm(join(cwd, path))
  for (const [path, contents] of saved) await put(cwd, path, contents)
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, old)
  for (const [path, contents] of saved) assert.equal(await read(cwd, path), contents, path)
  for (const path of added) await assert.rejects(read(cwd, path), { code: 'ENOENT' })
  console.log(`Upgraded ${old} to ${current}, then rebuilt ${old} after byte-for-byte rollback.`)
}

async function checkDistributedJourney() {
  const old = 'v0.8.0'
  const picker = 'app/widgets/primitives/picker.css'
  const cwd = await fixture('journey-upgrade', old, 'button', false, typescript6)
  const button = primitivePath('button')
  const theme = 'app/theme.css'
  const savedPaths = ['components.json', 'package.json', 'package-lock.json', 'main.tsx', button, theme, licensePath, ...checkerPaths, ...newCheckerPaths]
  const saved = new Map(await Promise.all(savedPaths.map(async (path) => [path, await read(cwd, path)])))
  await selectVersion(cwd, current, 'picker-actions', false)
  await install(cwd, '@assembly/build-check', '@assembly/button', '@assembly/picker-theme')
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await rejectBuild(cwd, button, `${await read(cwd, button)}\n`, /Assembly source drift/)
  await rejectBuild(cwd, picker, (await read(cwd, picker)) + '\n', /Assembly source drift/)
  const usage = `import { Button } from '~/widgets/primitives/button'\nexport const ProofButton = () => <Button className="p-4">Publish proof</Button>\n`
  await rejectBuild(cwd, 'app/widgets/usage.tsx', usage, /shadcn\/no-restyle/)
  await put(cwd, 'assembly.routes.json', JSON.stringify([['main.tsx']]))
  const localStyle = 'app/region.css'
  await put(cwd, localStyle, '.region-grid { display: grid; }\n')
  await put(cwd, 'main.tsx', `import './app/theme.css'
import './app/region.css'
import './app/widgets/primitives/picker.css'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button } from '~/widgets/primitives/button'
function Proof() {
  const [saved, setSaved] = useState(false)
  return <main><div className="region-grid"><Button variant="text" size="content" className="mt-4 w-full" onClick={() => setSaved(true)}>Save proof</Button></div>{saved && <span role="status">Proof saved</span>}</main>
}
createRoot(document.getElementById('root')!).render(<Proof />)
`)
  const advice = await build(cwd, current)
  assert.match(advice, /Tailwind-unknown occurrences.*match local CSS/)
  const { server: preview, url: pageUrl } = await servePages(0, join(cwd, 'dist'))
  try {
    await withInstallBrowser({ channel: process.env.PLAYWRIGHT_CHROME === '1' ? 'chrome' : undefined }, async (browser) => {
      const page = await browser.newPage({ viewport: { width: 390, height: 640 } })
      const { textLayoutProblems, responseProblems, contrastResults } = await import(pathToFileURL(join(cwd, 'scripts/check-ui-journey.mjs')).href)
      await page.goto(pageUrl)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const save = page.getByRole('button', { name: 'Save proof' })
      await save.focus()
      await page.keyboard.down('Space')
      assert.deepEqual(await save.evaluate((node) => {
        const style = getComputedStyle(node)
        return [style.translate, style.transitionDuration]
      }), ['none', '0s'])
      await page.keyboard.up('Space')
      const status = page.getByRole('status')
      assert.deepEqual(await responseProblems(status, 'Proof saved'), [])
      assert.deepEqual(await textLayoutProblems(status), [])
      const region = page.getByRole('main')
      assert.deepEqual(await textLayoutProblems(region), [])
      assert.deepEqual((await contrastResults(region)).violations, [])
    })
  } finally { await new Promise((done) => preview.close(done)) }
  for (const path of [...extraCheckerPaths, payloadPath(current, 'button'), localStyle, picker, 'assembly.routes.json', payloadPath(current, 'picker-theme')]) await rm(join(cwd, path))
  for (const [path, content] of saved) await put(cwd, path, content)
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, old)
  for (const [path, content] of saved) assert.equal(await read(cwd, path), content, path)
  for (const path of extraCheckerPaths) await assert.rejects(read(cwd, path), { code: 'ENOENT' })
  console.log(`Installed the ${current} checker, exercised the consumer in Chromium, and restored ${old} byte for byte.`)
}

async function checkExistingInstalls() {
  const filterBaseline = 'v0.7.3'
  await upgradeFilterComboboxAndRollback(await fixture('filter-v073', filterBaseline, 'combobox', false, typescript7), filterBaseline)
  await checkFilterCombobox(await fixture('filter-rsc', current, 'filter-combobox', true, typescript6), true)
  const guidanceBaseline = 'v0.7.2'
  await upgradeGuidanceAndRollback(await fixture('guidance', guidanceBaseline, 'button', false, typescript6), guidanceBaseline)
  await upgradeNestedAndRollback(await fixture('nested-v071', 'v0.7.1', 'select', false, typescript6))
  await upgradeVendorAndRollback(await fixture('vendor-v070', 'v0.7.0', 'select', false, typescript6))
  await upgradeHeightsAndRollback(await fixture('heights-v061', heightsBaseline, 'control-heights', false, typescript6))
  await checkInteractiveItems()
  await checkStandardItems()
  const choices = await fixture('choices-esbuild', current, 'typed-choices', false, typescript7, true)
  if (process.env.PLAYWRIGHT_CHROME === '1') await exerciseChoices(choices)
  const rscChoices = await fixture('choices-rsc', current, 'typed-choices', true, typescript6)
  for (const cwd of [choices, rscChoices]) {
    const path = primitivePath('combobox')
    await rejectBuild(cwd, path, `${await read(cwd, path)}\nexport const modified = true\n`, /Assembly source drift/)
    await rejectBuild(cwd, selectPath, `${await read(cwd, selectPath)}\nexport const modified = true\n`, /Assembly source drift/)
    await rejectBuild(cwd, choicesPath, (await read(cwd, choicesPath)).replace('aria-label="Batch"', 'aria-label="Batch" className="px-1"'), /SelectTrigger.*layout classes/)
  }
  await upgradeChoicesAndRollback(await fixture('choices-v030', choicesBaseline, 'list-controls', false, typescript7, true))
  const select = await fixture('select', current, 'select', false, typescript6)
  await rejectBuild(select, 'main.tsx', (await read(select, 'main.tsx')).replace('w-full min-w-max', 'px-1'), /SelectTrigger.*layout classes/)
  const rollback = await fixture('list', previous, 'list-controls', false, typescript7)
  await upgradeAndRollback(rollback)
  const v020 = await fixture('table-v020', baseline, 'table-controls', false, typescript7)
  await upgradePrimitivesAndRollback(v020)
  for (const rsc of [false, true]) {
    const consumer = await fixture(rsc ? 'rsc' : 'client', current, 'note-review', rsc, rsc ? typescript6 : typescript7)
    await rejectBuild(consumer, 'native.tsx', 'export const field = <input />\n', /native form field/)
    await rejectBuild(consumer, 'app/features/stock/local.tsx', 'export const layout = <div className="md:gap-[13px]" />\n', /local spacing overrides/)
    await rejectBuild(consumer, 'app/features/stock/local.css', '.stock { margin: 0; padding: 13px; }\n', /unapproved CSS spacing: padding/)
    await rejectBuild(consumer, 'app/widgets/primitives/local.tsx', 'export const field = <input />\n', /unapproved UI primitive/)
    await rejectBuild(consumer, tablePath, `${await read(consumer, tablePath)}\nexport const modified = true\n`, /Assembly source drift/)
    await rejectBuild(consumer, tablePath, null, /Assembly source missing/)
    await rejectBuild(consumer, 'app/features/notes/local.tsx', 'export { CSPProvider } from "@base-ui/react/csp-provider"\n', /through components\/ui/)
    for (const name of primitives) {
      const path = primitivePath(name)
      await rejectBuild(consumer, path, `${await read(consumer, path)}\nexport const modified = true\n`, /Assembly source drift/)
    }
    const inputPayload = payloadPath(current, 'input')
    const incomplete = JSON.parse(await read(consumer, inputPayload))
    incomplete.files.pop()
    await rejectBuild(consumer, inputPayload, incomplete, /Invalid frozen item inventory/)
    await build(consumer, current)
    console.log(`RSC ${rsc}: twelve separate invalid builds stopped before bundling; restored build passed.`)
  }
}

async function checkSelection() {
  const old = 'v0.10.0'
  const cwd = await fixture('selection-upgrade', old, 'button', false, typescript7, false, true)
  await build(cwd, old)
  const savedPaths = ['components.json', 'package.json', 'package-lock.json', 'main.tsx', primitivePath('button'), licensePath,
    ...checkerPaths, ...newCheckerPaths, ...extraCheckerPaths, payloadPath(old, 'button')]
  const saved = new Map(await Promise.all(savedPaths.map(async (path) => [path, await read(cwd, path)])))
  await selectVersion(cwd, current, 'selection', false)
  const preview = (...args) => exec(process.execPath, [cli, 'add', '@assembly/selection', ...args, '--cwd', cwd], { cwd })
  const dryRun = await preview('--dry-run')
  assert.match(dryRun.stdout + dryRun.stderr, /selection\.tsx/)
  const existingButton = await preview('--diff', 'button.tsx')
  assert.match(existingButton.stdout + existingButton.stderr, /media: /)
  for (const path of [selectionPath, tablePath]) await assert.rejects(read(cwd, path), { code: 'ENOENT' })
  await install(cwd, '@assembly/build-check')
  await preview('--yes', '--overwrite')
  assert.match(await read(cwd, primitivePath('button')), /media: /)
  await app(cwd, 'selection')
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  for (const [consumer, rsc] of [[cwd, false], [await fixture('selection-rsc', current, 'selection', true, typescript7, false, true), true]]) {
    const source = await read(consumer, selectionPath)
    assert.equal(/^['"]use client['"]/.test(source), rsc)
    assert.match(source, /from ['"]~\/widgets\/primitives\/table-controls['"]/)
    assert.match(source, /from ['"]~\/widgets\/primitives\/button['"]/)
    assert.match(source, /from ['"]~\/shared\/cn['"]/)
    await build(consumer, current)
    await rejectBuild(consumer, selectionPath, `${source}\nexport const drift = true\n`, /Assembly source drift/)
    await rejectBuild(consumer, tablePath, null, /Assembly source missing/)
    const path = payloadPath(current, 'selection')
    const payload = JSON.parse(await read(consumer, path))
    payload.files.pop()
    await rejectBuild(consumer, path, payload, /Invalid frozen item inventory/)
    await build(consumer, current)
    await selectionJourney(consumer)
    console.log(`Selection RSC ${rsc}: three invalid builds stopped before bundling; restored build and the installed table/card journey passed.`)
  }
  const added = [selectionPath, tablePath, selectionFixturePath, selectionCssPath, payloadPath(current, 'selection')]
  for (const path of added) await rm(join(cwd, path))
  for (const [path, contents] of saved) await put(cwd, path, contents)
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  await build(cwd, old)
  for (const [path, contents] of saved) assert.equal(await read(cwd, path), contents, path)
  for (const path of added) await assert.rejects(read(cwd, path), { code: 'ENOENT' })
  console.log(`Installed Selection after dry-run and diff, then rebuilt ${old} after byte-for-byte rollback.`)
}

async function checkSelectionTools() {
  for (const rsc of [false, true]) {
    const sample = await fixture('patterns-' + rsc, current, 'patterns', rsc, typescript7, false, true)
    await build(sample, current)
    const layout = 'app/widgets/assembly/pages.tsx'
    await rejectBuild(sample, layout, await read(sample, layout) + '\nexport const changed = true\n', /Assembly source drift/)
    const path = 'app/widgets/assembly/data-table.tsx'
    await rejectBuild(sample, path, await read(sample, path) + '\nexport const changed = true\n', /Assembly source drift/)
  }
  const standard = await fixture('interface-standard', current, 'interface-standard', false, typescript7, false, true)
  await build(standard, current)
  for (const file of ['portfolio.css','table-filter.css','navbar.mjs','check-interface.mjs']) {
    assert.equal(await read(standard, 'app/widgets/primitives/' + file), await readFile('standard/' + file, 'utf8'))
  }
  const checkerItemPath = (name) => `app/widgets/assembly/${name}.tsx`
  for (const [item, rsc] of [['selection-filters', false], ['selection-comparison', true]]) {
    const cwd = await fixture(`${item}-only`, current, item, rsc, typescript7, false, true)
    await build(cwd, current)
    assert.equal(/^['"]use client['"]/.test(await read(cwd, checkerItemPath(item))), rsc)
    for (const absent of itemsFor('selection-tools').filter((name) => name !== item)) {
      await assert.rejects(read(cwd, checkerItemPath(absent)), { code: 'ENOENT' })
    }
    console.log(`Installed and built ${item} independently (RSC ${rsc}).`)
  }
  for (const rsc of [false, true]) {
    const cwd = await fixture(`selection-tools-${rsc ? 'rsc' : 'spa'}`, current, 'selection-tools', rsc, typescript7, false, true)
    for (const item of selectionTools) {
      const path = checkerItemPath(item)
      const source = await read(cwd, path)
      const snapshot = JSON.parse(await read(cwd, payloadPath(current, item)))
      const original = snapshot.files.find(file => file.path === `src/components/assembly/${item}.tsx`).content
      assert.match(original, /^['"]use client['"]/)
      const aliased = original.replaceAll('@/lib/utils', '~/shared/cn').replaceAll('@/components/ui/', '~/widgets/primitives/')
      const expected = rsc || source === aliased ? aliased : aliased.replace(/^['"]use client['"];?\n\n?/, '')
      assert.equal(source, expected, item)
      assert.match(source, /from ['"]~\/shared\/cn['"]/)
      if (item === 'selection-filters') {
        assert.match(await read(cwd, primitivePath('filter-combobox')), /from ['"]~\/widgets\/primitives\/combobox['"]/)
        for (const dependency of ['button', 'menu', 'filter-combobox']) {
          assert.ok(source.includes(`~/widgets/primitives/${dependency}`))
        }
      }
      await rejectBuild(cwd, path, `${source}\nexport const drift = true\n`, /Assembly source drift/)
    }
    await rejectBuild(cwd, primitivePath('menu'), null, /Assembly source missing/)
    const snapshot = payloadPath(current, 'selection-comparison')
    const malformed = JSON.parse(await read(cwd, snapshot))
    malformed.files.pop()
    await rejectBuild(cwd, snapshot, malformed, /Invalid frozen item inventory/)
    await build(cwd, current)
    await installedSelectionToolsJourney(cwd)
    console.log(`Selection filters/comparison and Selection, RSC ${rsc}: invalid builds stopped before bundling; restored build and both collection journeys passed.`)
  }
}

try {
  if (process.env.ASSEMBLY_INSTALL_SELECTION_TOOLS_ONLY === '1') {
    await checkSelectionTools()
  } else {
    if (process.env.ASSEMBLY_INSTALL_CHECKER_ONLY !== '1') {
      await checkSelectionTools()
      await checkSelection()
    }
    await checkDistributedJourney()
    if (process.env.ASSEMBLY_INSTALL_CHECKER_ONLY !== '1') await checkExistingInstalls()
  }
} catch (error) {
  console.error(error.stdout, error.stderr)
  throw error
} finally {
  await new Promise((done) => server.close(done))
  await rm(root, { recursive: true, force: true })
}
