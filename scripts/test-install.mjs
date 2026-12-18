import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { servePages } from './serve-pages.mjs'

const exec = promisify(execFile)
const release = JSON.parse(await readFile('package.json', 'utf8'))
const current = `v${release.version}`
const previous = 'v0.1.1'
const baseline = 'v0.2.0'
const primitives = ['button', 'input', 'dialog', 'csp-provider']
const itemsFor = (item) => item === 'note-review' ? ['table-controls', ...primitives] : [item]
const usesTable = (item) => itemsFor(item).includes('table-controls')
const cli = resolve('node_modules/shadcn/dist/index.js')
const root = await mkdtemp(join(tmpdir(), 'assembly-install-'))
const { server, url } = await servePages()
const selectPath = 'app/widgets/primitives/select.tsx'
const listPath = 'app/widgets/assembly/list-controls.tsx'
const tablePath = 'app/widgets/primitives/table-controls.tsx'
const licensePath = 'app/widgets/primitives/assembly-license.md'
const notePath = 'app/features/notes/sample.tsx'
const primitivePath = (name) => `app/widgets/primitives/${name}.tsx`
const payloadPath = (version, item) => `.assembly/${version}/${item}.json`
const checkerPaths = [
  'scripts/check-assembly.mjs', 'scripts/check-ui.mjs',
  'scripts/assembly-check/package.json', 'scripts/assembly-check/package-lock.json',
]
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
  manifest.scripts.build = `node scripts/check-assembly.mjs ${items.join(' ')} && tsc --noEmit && vite build`
  await put(cwd, 'package.json', manifest)
}

async function build(cwd, version) {
  const { stdout } = await npm(cwd, 'run', 'build')
  assert.match(stdout, new RegExp(`Assembly ${version.replaceAll('.', '\\.')} source and UI checks passed`))
  assert.match(stdout, /built in /)
  const assets = (await read(cwd, 'dist/index.html')).match(/href="(\/assets\/[^\"]+\.css)"/)
  assert.ok(assets)
  assert.match(await read(cwd, `dist${assets[1]}`), /--color-background:#faf6ef/)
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

async function app(cwd, item) {
  let source
  if (usesTable(item)) {
    const sample = await readFile('src/components/catalog/table-sample.tsx', 'utf8')
    await put(cwd, 'app/features/stock/sample.tsx', sample.replace('@/components/ui/table-controls', '~/widgets/primitives/table-controls'))
    source = `import { TableSample } from '~/features/stock/sample'\nconst view = <TableSample />`
    if (item === 'note-review') {
      const notes = await readFile('src/components/catalog/note-sample.tsx', 'utf8')
      await put(cwd, notePath, notes.replaceAll('@/components/ui/', '~/widgets/primitives/'))
      source = `import { TableSample } from '~/features/stock/sample'\nimport { NoteSample } from '~/features/notes/sample'\nimport { CSPProvider } from '~/widgets/primitives/csp-provider'\nconst view = <CSPProvider><TableSample /><NoteSample /></CSPProvider>`
    }
  } else if (item === 'list-controls') {
    source = `import { ListControls } from '~/widgets/assembly/list-controls'\nconst choice = { options: [{ value: 'a', label: 'A' }], value: 'a', onValueChange: () => {} }\nconst view = <ListControls filter={{ ...choice, label: 'Group' }} sort={{ ...choice, label: 'Order' }} />`
  } else {
    source = `import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '~/widgets/primitives/select'\nconst view = <Select defaultValue="a" items={[{ value: 'a', label: 'A' }]}><SelectTrigger aria-label="Option" className="w-full min-w-max"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="a">A</SelectItem></SelectGroup></SelectContent></Select>`
  }
  await put(cwd, 'main.tsx', `import { createRoot } from 'react-dom/client'\nimport './app/theme.css'\n${source}\ncreateRoot(document.getElementById('root')!).render(view)\n`)
}

async function fixture(name, version, item, rsc, typescript) {
  const cwd = join(root, name)
  const { react, 'react-dom': reactDom, clsx, 'tailwind-merge': tailwindMerge } = release.dependencies
  const devDependencies = Object.fromEntries(['vite', '@vitejs/plugin-react', '@types/react', '@types/react-dom', 'tailwindcss', '@tailwindcss/vite', 'tw-animate-css', 'shadcn'].map((dependency) => [dependency, release.devDependencies[dependency]]))
  await put(cwd, 'package.json', {
    name: `assembly-install-${name}`, type: 'module', private: true,
    scripts: {}, dependencies: { react, 'react-dom': reactDom, clsx, 'tailwind-merge': tailwindMerge },
    devDependencies: { ...devDependencies, typescript },
  })
  await put(cwd, '.npmrc', 'save-exact=true\n')
  await put(cwd, 'tsconfig.json', {
    compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, paths: { '~/*': ['./app/*'] }, types: ['vite/client'], skipLibCheck: true, noEmit: true }, include: ['main.tsx', 'app'],
  })
  await put(cwd, 'app/shared/cn.ts', `import { clsx, type ClassValue } from 'clsx'\nimport { twMerge } from 'tailwind-merge'\nexport const cn = (...values: ClassValue[]) => twMerge(clsx(values))\n`)
  await put(cwd, 'app/theme.css', `@import 'tailwindcss';\n@import 'tw-animate-css';\n@import 'shadcn/tailwind.css';\n@theme static { --color-background: #faf6ef; --color-popover: #f9f5ec; --color-foreground: #242424; --color-popover-foreground: #242424; --color-accent: #ececf5; --color-accent-foreground: #222; --color-input: #777; --color-border: #999; --color-ring: #246; --color-muted-foreground: #555; --color-muted: #efebe0; --color-destructive: #a22; }\nbody { padding: calc(var(--spacing) * 3); }\n`)
  await put(cwd, 'index.html', '<!doctype html><html lang="en"><head><title>Assembly installation</title></head><body><div id="root"></div><script type="module" src="/main.tsx"></script></body></html>')
  await put(cwd, 'vite.config.mjs', `import tailwind from '@tailwindcss/vite';\nimport react from '@vitejs/plugin-react';\nimport { fileURLToPath } from 'node:url'\nexport default { plugins: [react(), tailwind()], resolve: { alias: { '~': fileURLToPath(new URL('./app', import.meta.url)) } } }\n`)
  await selectVersion(cwd, version, item, rsc)
  await npm(cwd, 'install', '--strict-peer-deps', '--no-audit', '--no-fund')
  await install(cwd, address(version === previous ? current : version, 'build-check'),
    ...itemsFor(item).map((name) => name === 'select' ? address(version, name) : `@assembly/${name}`))
  await npm(cwd, 'ci', '--prefix', 'scripts/assembly-check', '--strict-peer-deps', '--no-fund')
  if (usesTable(item)) await npm(cwd, 'install', '--save-exact', '--strict-peer-deps', '--no-fund', `@tanstack/react-table@${release.dependencies['@tanstack/react-table']}`)
  await app(cwd, item)
  await npm(cwd, 'ci', '--strict-peer-deps', '--no-fund')
  assert.equal((await npm(cwd, 'exec', '--', 'tsc', '--version')).stdout.trim(), `Version ${typescript}`)
  assert.equal((await npm(cwd, 'exec', '--prefix', 'scripts/assembly-check', '--', 'tsc', '--version')).stdout.trim(), 'Version 6.0.3')
  const installed = JSON.parse(await read(cwd, 'package.json'))
  for (const name of ['@base-ui/react', '@tabler/icons-react']) assert.equal(installed.dependencies[name], release.dependencies[name])
  const sourcePath = usesTable(item) ? tablePath : selectPath
  assert.match(await read(cwd, sourcePath), /from ["']~\/shared\/cn["']/)
  assert.equal((await read(cwd, sourcePath)).startsWith("'use client'"), usesTable(item) && rsc)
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
  assert.equal(await read(cwd, licensePath), await readFile('docs/registry-license.md', 'utf8'))
  await build(cwd, version)
  console.log(`Installed and built ${version}/${item} with rewritten aliases, RSC ${rsc}, TypeScript ${typescript} and local theme.`)
  return cwd
}

async function upgradeAndRollback(cwd) {
  const oldPaths = ['components.json', 'package.json', 'package-lock.json', 'main.tsx', 'app/theme.css', selectPath, listPath, licensePath, `.assembly/${previous}/list-controls.json`]
  const saved = await Promise.all(oldPaths.map(async (path) => [path, await read(cwd, path)]))
  await selectVersion(cwd, current, 'table-controls', false)
  await install(cwd, '@assembly/table-controls')
  await npm(cwd, 'install', '--save-exact', '--strict-peer-deps', '--no-fund', `@tanstack/react-table@${release.dependencies['@tanstack/react-table']}`)
  await app(cwd, 'table-controls')
  await rm(join(cwd, selectPath))
  await rm(join(cwd, listPath))
  await build(cwd, current)
  await assert.rejects(read(cwd, selectPath), { code: 'ENOENT' })
  await assert.rejects(read(cwd, listPath), { code: 'ENOENT' })
  assert.notEqual(await read(cwd, 'package-lock.json'), saved.find(([path]) => path === 'package-lock.json')[1])
  for (const path of [tablePath, 'app/features/stock/sample.tsx', `.assembly/${current}/table-controls.json`]) await rm(join(cwd, path))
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
  const added = [notePath, ...primitives.map(primitivePath), ...itemsFor('note-review').map((item) => payloadPath(current, item))]
  const saved = new Map(await Promise.all(originalPaths.map(async (path) => [path, await read(cwd, path)])))
  await selectVersion(cwd, current, 'note-review', false)
  await install(cwd, '@assembly/build-check', '@assembly/table-controls')
  for (const primitive of primitives) await install(cwd, `@assembly/${primitive}`)
  await app(cwd, 'note-review')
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

try {
  const select = await fixture('select', current, 'select', false, release.devDependencies.typescript)
  await rejectBuild(select, 'main.tsx', (await read(select, 'main.tsx')).replace('w-full min-w-max', 'px-1'), /SelectTrigger.*layout classes/)
  const rollback = await fixture('list', previous, 'list-controls', false, '7.0.2')
  await upgradeAndRollback(rollback)
  const v020 = await fixture('table-v020', baseline, 'table-controls', false, '7.0.2')
  await upgradePrimitivesAndRollback(v020)
  for (const rsc of [false, true]) {
    const consumer = await fixture(rsc ? 'rsc' : 'client', current, 'note-review', rsc, rsc ? release.devDependencies.typescript : '7.0.2')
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
} catch (error) {
  console.error(error.stdout, error.stderr)
  throw error
} finally {
  await new Promise((done) => server.close(done))
  await rm(root, { recursive: true, force: true })
}
