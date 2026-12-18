import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { servePages } from './serve-pages.mjs'

const exec = promisify(execFile)
const root = await mkdtemp(join(tmpdir(), 'assembly-install-'))
const { server, url } = await servePages()
const release = JSON.parse(await readFile('package.json', 'utf8'))
const cli = resolve('node_modules/shadcn/dist/index.js')
const names = ['select', 'list-controls']
const stdout = ({ stdout }) => console.log(stdout.trim())

async function fixture(item, address) {
  const cwd = join(root, item)
  await mkdir(join(cwd, 'app/shared'), { recursive: true })
  const { react, 'react-dom': reactDom, clsx, 'tailwind-merge': tailwindMerge } = release.dependencies
  await writeFile(join(cwd, 'package.json'), JSON.stringify({
    name: `assembly-install-${item}`,
    type: 'module',
    private: true,
    dependencies: { react, 'react-dom': reactDom, clsx, 'tailwind-merge': tailwindMerge },
    devDependencies: Object.fromEntries(['vite', '@vitejs/plugin-react', 'typescript', '@types/react', '@types/react-dom', 'tailwindcss', '@tailwindcss/vite', 'tw-animate-css', 'shadcn'].map((name) => [name, release.devDependencies[name]])),
  }))
  await writeFile(join(cwd, '.npmrc'), 'save-exact=true\n')
  await writeFile(join(cwd, 'components.json'), JSON.stringify({
    $schema: 'https://ui.shadcn.com/schema.json', style: 'base-nova', rsc: false, tsx: true,
    tailwind: { config: '', css: 'app/theme.css', baseColor: 'neutral', cssVariables: true, prefix: '' },
    iconLibrary: 'tabler',
    aliases: { components: '~/widgets', utils: '~/shared/cn', ui: '~/widgets/primitives', lib: '~/shared', hooks: '~/hooks' },
    registries: { '@assembly': `${url}r/v${release.version}/{name}.json` },
  }))
  await writeFile(join(cwd, 'tsconfig.json'), JSON.stringify({
    compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, paths: { '~/*': ['./app/*'] }, types: ["vite/client"], skipLibCheck: true, noEmit: true }, include: ['app'],
  }))
  await writeFile(join(cwd, 'app/shared/cn.ts'), `import { clsx, type ClassValue } from 'clsx'\nimport { twMerge } from 'tailwind-merge'\nexport const cn = (...x: ClassValue[]) => twMerge(clsx(x))\n`)
  await writeFile(join(cwd, 'app/theme.css'), `@import 'tailwindcss';\n@import 'tw-animate-css';\n@import 'shadcn/tailwind.css';\n@theme { --color-background: white; --color-popover: white; --color-foreground: #242424; --color-popover-foreground: #242424; --color-accent: #ececf5; --color-accent-foreground: #222; --color-input: #777; --color-border: #999; --color-ring: #246; --color-muted-foreground: #555; --color-destructive: #a22; }\n`)
  await writeFile(join(cwd, 'index.html'), '<!DOCTYPE html><html lang="en"><head><title>Assembly installation</title></head><body><div id="root"></div><script type="module" src="/app/main.tsx"></script></body></html>')
  await writeFile(join(cwd, 'vite.config.mjs'), `import tailwind from '@tailwindcss/vite';\nimport react from '@vitejs/plugin-react';\nexport default { plugins: [react(), tailwind()], resolve: { alias: { '~': new URL('./app', import.meta.url).pathname } } }\n`)
  await writeFile(join(cwd, 'app/main.tsx'), `import { createRoot } from 'react-dom/client'\nimport './theme.css'\n${item === 'list-controls'
    ? `import { ListControls } from '~/widgets/assembly/list-controls'\nconst choice = { options: [{ value: 'a', label: 'A' }], value: 'a', onValueChange: () => {} }\nconst view = <ListControls filter={{ ...choice, label: 'Group' }} sort={{ ...choice, label: 'Order' }} />`
    : `import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '~/widgets/primitives/select'\nconst view = <Select defaultValue="a" items={[{ value: 'a', label: 'A' }]}><SelectTrigger aria-label="Option"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="a">A</SelectItem></SelectGroup></SelectContent></Select>`}\ncreateRoot(document.getElementById('root')!).render(view)\n`)
  await exec('npm', ['install', '--no-audit', '--no-fund'], { cwd })
  stdout(await exec(process.execPath, [cli, 'add', address, '--yes', '--cwd', cwd], { cwd }))
  const expectManifest = JSON.parse(await readFile(`dist/r/v${release.version}/${item}.json`, 'utf8'))
  const installed = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'))
  for (const name of ['@base-ui/react', '@tabler/icons-react']) {
    assert.ok(expectManifest.dependencies.includes(`${name}@${installed.dependencies[name]}`))
  }
  const select = await readFile(join(cwd, 'app/widgets/primitives/select.tsx'), 'utf8')
  assert.match(select, /from ["']~\/shared\/cn["']/)
  const license = await readFile(join(cwd, 'app/widgets/primitives/assembly-license.md'), 'utf8')
  assert.equal(license, await readFile('docs/registry-license.md', 'utf8'))
  await exec('npm', ['exec', '--', 'tsc', '--noEmit'], { cwd })
  stdout(await exec('npm', ['exec', '--', 'vite', 'build'], { cwd }))
  console.log(`Installed ${item} from the pinned HTTP registry with rewritten aliases and MIT notices.`)
}

try {
  await fixture(names[0], `${url}r/v${release.version}/select.json`)
  await fixture(names[1], '@assembly/list-controls')
} catch (error) {
  console.error(error.stdout, error.stderr)
  throw error
} finally {
  await new Promise((done) => server.close(done))
  await rm(root, { recursive: true, force: true })
}
