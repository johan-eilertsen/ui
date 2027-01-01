import { lstat, readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertCatalogFonts, catalogFontNotices, fontNoticePath } from './catalog-fonts.mjs'
import { assertSnapshot, releaseInventories } from './registry.mjs'

const asset = /^assets\/index-[A-Za-z0-9_-]+\.(js|css)$/
const buildCheck = /^r\/v\d+\.\d+\.\d+\/build-check\.json$/
const checkerLockPath = 'scripts/assembly-check/package-lock.json'
const historicFunding = new Set(['https://github.com/sponsors/ai', 'https://opencollective.com/postcss/', 'https://tidelift.com/funding/github/npm/postcss'])
const allowedOrigins = new Set([
  'https://base-ui.com',
  'https://github.com',
  'https://ui.johaneilertsen.no',
  'https://johan-eilertsen.github.io',
  'https://react.dev',
  'https://tailwindcss.com',
  'https://ui.shadcn.com',
  'https://www.w3.org',
  'http://www.w3.org',
])

function stripCheckerLockUrls(name, text) {
  if (!buildCheck.test(name)) return text
  const item = JSON.parse(text)
  const lock = item.files?.find(({ path }) => path === checkerLockPath)
  if (!lock) return text
  const value = JSON.parse(lock.content)
  for (const [path, entry] of Object.entries(value.packages ?? {})) {
    if (path === '') continue
    const pkg = path.split('node_modules/').at(-1)
    const basename = pkg.split('/').at(-1)
    if (!path.startsWith('node_modules/') || !/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(pkg) ||
      !/^\d+\.\d+\.\d+(?:[-+][\w.+-]+)?$/.test(entry.version) ||
      entry.resolved !== `https://registry.npmjs.org/${pkg}/-/${basename}-${entry.version}.tgz` ||
      !/^sha512-[A-Za-z0-9+/]+={0,2}$/.test(entry.integrity)) {
      throw new Error(`Unapproved npm package resolution in ${name}: ${path}`)
    }
    delete entry.resolved
    for (const funding of [entry.funding].flat()) if (historicFunding.has(funding?.url)) delete funding.url
  }
  lock.content = JSON.stringify(value)
  return JSON.stringify(item)
}

export function assertPublicText(name, text) {
  if (/sourceMappingURL=|-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|\bgh[pousr]_[A-Za-z\d]{25,}|\bgithub_pat_[A-Za-z\d_]{40,}|(?:\/Users\/|\/home\/)[^\s/]+\/|\.openclaw\b/i.test(text)) {
    throw new Error(`Forbidden artifact content in ${name}`)
  }
  for (const match of stripCheckerLockUrls(name, text).matchAll(/https?:\/\/[^\s"'`<>\\)]+/g)) {
    const url = URL.parse(match[0].replace(/[.,;]+$/, ''))
    if (!url || !allowedOrigins.has(url.origin) ||
        (url.hostname === 'github.com' && url.pathname !== '/johan-eilertsen/ui') ||
        (url.hostname === 'johan-eilertsen.github.io' && (!/^r\/v0\.1\.0\/(?:registry|select|list-controls)\.json$/.test(name) || !url.pathname.startsWith('/ui/')))) {
      throw new Error(`Unapproved URL in ${name}: ${match[0]}`)
    }
  }
}

export async function inspect() {
  const required = new Set(['index.html', 'r/index.html', 'LICENSE.txt', fontNoticePath])
  for (const [release, names] of await releaseInventories()) {
    for (const name of names) required.add(`r/${release}/${name}`)
  }
  const seen = new Set()
  const assets = new Set()
  async function walk(dir = '') {
    for (const entry of await readdir(`dist/${dir}`)) {
      const path = `${dir}${entry}`
      const status = await lstat(`dist/${path}`)
      if (status.isDirectory()) {
        if (path !== 'assets' && path !== 'r' && ![...required].some((file) => file.startsWith(`${path}/`))) {
          throw new Error(`Unexpected output directory: ${path}`)
        }
        await walk(`${path}/`)
      } else {
        if (!status.isFile() || status.nlink !== 1 || (!asset.test(path) && !required.has(path))) {
          throw new Error(`Unexpected output file: ${path}`)
        }
        const text = await readFile(`dist/${path}`, 'utf8')
        if (!text) throw new Error(`Empty output file: ${path}`)
        if (path === fontNoticePath) {
          if (text !== await catalogFontNotices()) throw new Error('Unexpected catalog font notices')
        } else {
          assertPublicText(path, text)
        }
        if (asset.test(path) && path.endsWith('.css')) await assertCatalogFonts(text)
        seen.add(path)
        if (asset.test(path)) assets.add(path)
      }
    }
  }
  await walk()
  if ([...required].some((file) => !seen.has(file))) throw new Error('Missing required static output')
  const html = await readFile('dist/index.html', 'utf8')
  assertSnapshot(await readFile('dist/index.html'), await readFile('dist/r/index.html'), 'catalog entry')
  for (const [version, names] of await releaseInventories()) {
    for (const name of names) {
      const path = version + '/' + name
      assertSnapshot(await readFile('releases/' + path), await readFile('dist/r/' + path), path)
    }
  }
  const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(([, path]) => path)
  if (assets.size !== 2 || ![...assets].every((name) => urls.includes(`/${name}`)) || urls.some((url) => !assets.has(url.slice(1)))) {
    throw new Error('Expected only root-relative, fingerprinted CSS and JS in index.html')
  }
  console.log('Static artifact allowlist, contents, and root-relative asset URLs passed.')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await inspect()
