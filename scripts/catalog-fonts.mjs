import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const fontNoticePath = 'FONT-LICENSES.txt'

const packages = [
  ['@fontsource-variable/figtree', 'figtree-latin-wght-normal'],
  ['@fontsource-variable/archivo', 'archivo-latin-wght-normal'],
  ['@fontsource-variable/newsreader', 'newsreader-latin-wght-normal'],
  ['@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-400-normal', 'ibm-plex-mono-latin-500-normal'],
  ['@fontsource/fraunces', 'fraunces-latin-500-normal'],
  ['@fontsource-variable/source-sans-3', 'source-sans-3-latin-wght-normal'],
  ['@fontsource-variable/public-sans', 'public-sans-latin-wght-normal'],
]

export async function catalogFontNotices() {
  const notices = await Promise.all(packages.map(async ([name]) => {
    const notice = await readFile(`node_modules/${name}/LICENSE`, 'utf8')
    if (!notice.includes('SIL OPEN FONT LICENSE Version 1.1')) throw new Error(`Expected an OFL 1.1 notice for ${name}`)
    return `${name}\n\n${notice.trim()}`
  }))
  return `${notices.join('\n\n===========================================================\n\n')}\n`
}

export async function assertCatalogFonts(css) {
  const expected = await Promise.all(packages.flatMap(([name, ...files]) => files.map(async (file) => {
    const font = await readFile(`node_modules/${name}/files/${file}.woff2`)
    return `data:font/woff2;base64,${font.toString('base64')}`
  })))
  const sources = [...css.matchAll(/@font-face\s*\{([^}]+)\}/g)].flatMap(([, block]) =>
    [...block.matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/g)].map(([, url]) => url))
  if (sources.sort().join('\n') !== expected.sort().join('\n')) throw new Error('Expected only the pinned catalog Latin WOFF2 fonts in CSS')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  await writeFile(`dist/${fontNoticePath}`, await catalogFontNotices())
}
