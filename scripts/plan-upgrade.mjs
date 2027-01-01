import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { releaseInventories } from './registry.mjs'

const { version, devDependencies } = JSON.parse(await readFile('package.json', 'utf8'))
const target = 'v' + version
const url = (pin, name) => 'https://ui.johaneilertsen.no/r/' + pin + '/' + name + '.json'

function sources(payload) {
  const paths = new Map()
  for (const { path, target, content, type } of payload.files) {
    if (!path || paths.has(path) || typeof content !== 'string') throw new Error('Invalid source in ' + payload.name)
    paths.set(path, JSON.stringify([target, type, content]))
  }
  return paths
}

export async function planUpgrade(from, names) {
  const inventory = await releaseInventories()
  if (!inventory.has(from)) throw new Error('Unknown source release')
  if (!names.length || new Set(names).size !== names.length) throw new Error('Specify each installed item once')
  const changes = []
  for (const name of names) {
    const read = async pin => {
      if (name === 'registry' || !inventory.get(pin).has(name + '.json')) throw new Error('Unknown registry item')
      const bytes = await readFile('releases/' + pin + '/' + name + '.json')
      const payload = JSON.parse(bytes)
      if (payload.name !== name) throw new Error('Wrong payload')
      return { bytes, files: sources(payload), dependencies: payload.dependencies ?? [] }
    }
    const before = await read(from)
    const after = await read(target)
    const paths = new Set([...before.files.keys(), ...after.files.keys()])
    changes.push({
      name, changed: !before.bytes.equals(after.bytes),
      files: [...paths].filter(path => before.files.get(path) !== after.files.get(path)),
      added: after.dependencies.filter(dep => !before.dependencies.includes(dep)),
      removed: before.dependencies.filter(dep => !after.dependencies.includes(dep)),
      preview: 'npx shadcn@' + devDependencies.shadcn + ' add ' + url(target, name) + ' --dry-run',
      rollback: url(from, name),
    })
  }
  return { from, target, changes }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  console.log(JSON.stringify(await planUpgrade(process.argv[2], process.argv.slice(3)), null, 2))
}
