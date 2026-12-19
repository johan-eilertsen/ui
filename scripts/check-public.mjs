import { lstat, readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertCatalogFonts, catalogFontNotices, fontNoticePath } from './catalog-fonts.mjs'
import { releaseInventories } from './registry.mjs'

const asset = /^assets\/index-[A-Za-z0-9_-]+\.(js|css)$/
const buildCheck = /^r\/v\d+\.\d+\.\d+\/build-check\.json$/
const parserTarballs = new Set([
  'nanoid/-/nanoid-3.3.20.tgz', 'picocolors/-/picocolors-1.1.1.tgz', 'postcss/-/postcss-8.5.34.tgz',
  'postcss-value-parser/-/postcss-value-parser-4.2.0.tgz', 'source-map-js/-/source-map-js-1.3.0.tgz',
  'typescript/-/typescript-6.0.3.tgz',
].map((path) => `https://registry.npmjs.org/${path}`).concat(['https://github.com/sponsors/ai', 'https://opencollective.com/postcss/', 'https://tidelift.com/funding/github/npm/postcss']))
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

export function assertPublicText(name, text) {
  if (/sourceMappingURL=|-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|\bgh[pousr]_[A-Za-z\d]{25,}|\bgithub_pat_[A-Za-z\d_]{40,}|(?:\/Users\/|\/home\/)[^\s/]+\/|\.openclaw\b/i.test(text)) {
    throw new Error(`Forbidden artifact content in ${name}`)
  }
  for (const match of text.matchAll(/https?:\/\/[^\s"'`<>\\)]+/g)) {
    const url = URL.parse(match[0].replace(/[.,;]+$/, ''))
    if (buildCheck.test(name) && parserTarballs.has(url?.href)) continue
    if (!url || !allowedOrigins.has(url.origin) ||
        (url.hostname === 'github.com' && url.pathname !== '/johan-eilertsen/ui') ||
        (url.hostname === 'johan-eilertsen.github.io' && (!/^r\/v0\.1\.0\/(?:registry|select|list-controls)\.json$/.test(name) || !url.pathname.startsWith('/ui/')))) {
      throw new Error(`Unapproved URL in ${name}: ${match[0]}`)
    }
  }
}

async function inspect() {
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
  const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(([, path]) => path)
  if (assets.size !== 2 || ![...assets].every((name) => urls.includes(`/${name}`)) || urls.some((url) => !assets.has(url.slice(1)))) {
    throw new Error('Expected only root-relative, fingerprinted CSS and JS in index.html')
  }
  console.log('Static artifact allowlist, contents, and root-relative asset URLs passed.')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await inspect()
