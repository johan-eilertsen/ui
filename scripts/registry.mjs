import { copyFile, mkdir, readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const versionName = /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/
const itemName = /^(?!registry$)[a-z0-9]+(?:-[a-z0-9]+)*$/
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const active = `v${version}`

export function assertSnapshot(published, generated, name) {
  if (!published.equals(generated)) {
    throw new Error(`Release payload drift: ${name}. Do not change a released snapshot; create a new version.`)
  }
}

export async function releaseInventories() {
  const entries = await readdir('releases', { withFileTypes: true })
  if (!entries.some((entry) => entry.name === active)) throw new Error(`Missing release snapshot ${active}`)
  const inventories = new Map()
  for (const entry of entries) {
    const release = entry.name
    if (!entry.isDirectory() || !versionName.test(release)) throw new Error(`Unexpected release entry: ${release}`)
    const files = await readdir(`releases/${release}`, { withFileTypes: true })
    if (!files.some((file) => file.isFile() && file.name === 'registry.json')) throw new Error(`Missing manifest in ${release}`)
    const { items } = JSON.parse(await readFile(`releases/${release}/registry.json`, 'utf8'))
    if (!Array.isArray(items) || items.length === 0 || items.some((item) => typeof item?.name !== 'string' || !itemName.test(item.name))) {
      throw new Error(`Invalid manifest in ${release}`)
    }
    const names = new Set(['registry.json', ...items.map(({ name }) => `${name}.json`)])
    if (names.size !== items.length + 1 || files.length !== names.size || files.some((file) => !file.isFile() || !names.has(file.name))) {
      throw new Error(`Unexpected payload inventory in ${release}`)
    }
    inventories.set(release, names)
  }
  return inventories
}

async function check() {
  const names = (await releaseInventories()).get(active)
  const generated = await readdir('.registry-build')
  if (generated.length !== names.size || generated.some((name) => !names.has(name))) throw new Error('Generated registry inventory does not match the active release')
  for (const name of names) {
    assertSnapshot(await readFile(`releases/${active}/${name}`), await readFile(`.registry-build/${name}`), name)
  }
  console.log(`Registry sources match ${active}.`)
}

async function publish() {
  for (const [release, names] of await releaseInventories()) {
    const target = `dist/r/${release}`
    await mkdir(target, { recursive: true })
    for (const name of names) await copyFile(`releases/${release}/${name}`, `${target}/${name}`)
  }
  await copyFile('dist/index.html', 'dist/r/index.html')
  await copyFile('docs/registry-license.md', 'dist/LICENSE.txt')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  if (process.argv[2] === 'check') await check()
  else if (process.argv[2] === 'publish') await publish()
  else throw new Error('Expected check or publish')
}
