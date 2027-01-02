import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { releaseInventories } from './registry.mjs'

const release = 'v' + JSON.parse(await readFile('package.json', 'utf8')).version
export async function verifyRelease(pin) {
  const inventory = await releaseInventories()
  if (!inventory.has(pin)) throw new Error('Unknown release')
  for (const file of inventory.get(pin)) {
    const res = await fetch('https://ui.johaneilertsen.no/r/' + pin + '/' + file, {redirect:'error', signal:AbortSignal.timeout(15000)})
    if (!res.ok || !Buffer.from(await res.arrayBuffer()).equals(await readFile('releases/' + pin + '/' + file))) {
      throw new Error('Publication mismatch: ' + file)
    }
  }
}

const manifest = 'assembly.sources.json'

export async function propose(root, target = release) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  if (git('rev-parse', '--show-prefix').trim() || git('status', '--porcelain').trim()) {
    throw new Error('Start at a clean repository root')
  }
  const head = git('rev-parse', 'HEAD').trim()
  const read = path => {
    if (!/^[\w-]+(?:\.[\w-]+)*(?:\/[\w-]+(?:\.[\w-]+)*)*$/.test(path) ||
      !git('ls-tree', head, '--', path).startsWith('100644 blob ')) throw new Error('Expected a tracked source file')
    return git('show', head + ':' + path)
  }
  const raw = read(manifest)
  const { version: from, files } = JSON.parse(raw)
  const inventory = await releaseInventories()
  if (![from, target].every(pin => inventory.has(pin))) throw new Error('Unknown release')
  const mapping = Object.entries(files)
  if (!mapping.length || new Set([manifest, ...Object.values(files)]).size !== mapping.length + 1) throw new Error('Empty or ambiguous source map')
  const sources = async pin => {
    const result = new Map()
    for (const name of inventory.get(pin)) {
      if (name === 'registry.json') continue
      const payload = JSON.parse(await readFile('releases/' + pin + '/' + name, 'utf8'))
      for (const file of payload.files) {
        if (!Object.hasOwn(files, file.path)) continue
        if (result.has(file.path) && result.get(file.path) !== file.content) throw new Error('Conflicting source')
        result.set(file.path, file.content)
      }
    }
    return result
  }
  const before = await sources(from)
  const after = await sources(target)
  const changed = []
  const conflicts = []
  const edits = new Map()
  for (const [source, path] of mapping) {
    if (!before.has(source) || !after.has(source)) throw new Error('Unknown or moved source')
    const actual = read(path)
    if (actual !== before.get(source)) conflicts.push(path)
    if (before.get(source) !== after.get(source)) {
      changed.push(path)
      edits.set(path, after.get(source))
    }
  }
  if (conflicts.length) edits.clear()
  else if (from !== target) edits.set(manifest, JSON.stringify({ ...JSON.parse(raw), version: target }, null, 2) + '\n')
  const status = conflicts.length ? 'local-changes' : changed.length ? 'upgrade' : 'identical'
  return { report: { head, from, target, status, changed, conflicts }, edits }
}

export async function draft(root, repo, run, pinned = release) {
  if (typeof repo !== 'string' || !/^[\w-]+\/[\w-][\w.-]*$/.test(repo)) throw new Error('Specify the consumer repository')
  const { report, edits } = await propose(root, pinned)
  if (report.status !== 'upgrade') return report
  const api = (path, body) => run('repos/' + repo + '/' + path, body)
  const branch = 'assembly/' + pinned
  const base = await api('commits/main')
  if (base.sha !== report.head) throw new Error('Consumer main moved')
  const existing = await api('pulls?state=open&base=main&head=' + repo.split('/')[0] + ':' + branch)
  if (existing.length) return { ...report, existing: existing[0].html_url }
  const tree = await api('git/trees', {
    base_tree: base.commit.tree.sha,
    tree: Array.from(edits, ([path, content]) => ({ path, content, mode: '100644', type: 'blob' })),
  })
  const title = 'Update mapped Assembly sources to ' + pinned
  const commit = await api('git/commits', { message: title, tree: tree.sha, parents: [report.head] })
  await api('git/refs', { ref: 'refs/heads/' + branch, sha: commit.sha })
  const pr = await api('pulls', {
    title, draft: true, head: branch, base: 'main',
    body: 'Review the mapped files and any dependencies. Run the product build, theme and interaction tests. Restore the previous set together to roll back. Verify the active revision after deployment.',
  })
  return { ...report, draft: pr.html_url }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [root, flag, repo] = process.argv.slice(2)
  if (!root || (flag && flag !== '--draft')) throw new Error('Expected consumer root and optional --draft owner/repo')
  const run = (path, body) => JSON.parse(execFileSync('gh', ['api', path, ...(body ? ['--input', '-'] : [])], {
    input: body && JSON.stringify(body), encoding: 'utf8',
  }))
  if (flag) await verifyRelease(release)
  const report = flag ? await draft(root, repo, run) : (await propose(root)).report
  console.log(JSON.stringify(report, null, 2))
  if (report.conflicts.length) process.exitCode = 1
}
