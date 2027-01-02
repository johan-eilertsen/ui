import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { draft, propose } from '../scripts/propose-upgrade.mjs'

const original = 'v0.17.0'
const updated = 'v0.17.2'
const source = 'src/components/ui/filter-combobox.tsx'
const file = 'filter.tsx'
const version = 'assembly.sources.json'

async function sample(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'assembly-consumer-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  const git = (...args) => execFileSync('git', args, {cwd, encoding:'utf8'})
  const save = async edits => {
    for (const [path, text] of edits) await writeFile(join(cwd, path), text)
    git('add', '.')
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'Test')
  }
  git('init', '-q')
  const payload = JSON.parse(await readFile('releases/' + original + '/filter-combobox.json', 'utf8'))
  const initial = payload.files.find(x => x.path === source).content
  const map = JSON.stringify({version:original,files:{[source]:file}},null,2) + '\n'
  await save([[file, initial],[version,map]])
  return { cwd, save, initial, map }
}

test('reports real source changes, rolls back exactly and refuses local edits', async t => {
  const {cwd, save, initial, map} = await sample(t)
  const next = await propose(cwd, updated)
  assert.deepEqual(next.report.changed, [file])
  await save(next.edits)
  assert.equal((await propose(cwd, updated)).report.status, 'identical')
  const rollback = await propose(cwd, original)
  assert.equal(rollback.edits.get(file), initial)
  assert.equal(rollback.edits.get(version), map)
  await save(rollback.edits)
  await writeFile(join(cwd,file), 'changed')
  await assert.rejects(propose(cwd, updated), /clean/)
  await save([[file, 'local variant']])
  const result = await propose(cwd, updated)
  assert.equal(result.report.status, 'local-changes')
  assert.equal(result.edits.size, 0)
  await save([[version, map.replace(file, '../outside')]])
  await assert.rejects(propose(cwd, updated), /tracked source/)
})

test('only proposes drafts against the inspected head and reuses an existing proposal', async t => {
  const {cwd} = await sample(t)
  const {report} = await propose(cwd, updated)
  const calls = []
  const main = {sha:report.head,commit:{tree:{sha:'base'}}}
  const repo = 'sample/consumer'
  const run = async (path,body) => {
    if (!body) return path.includes('pulls?') ? [] : main
    calls.push([path,body])
    return {sha:'created',html_url:'draft-url'}
  }
  await assert.rejects(draft(cwd, repo, async () => ({sha:'stale'}), updated), /moved/)
  assert.equal((await draft(cwd,repo,run,updated)).draft, 'draft-url')
  assert.deepEqual(calls[0][1].tree.map(x => x.path),[file,version])
  assert.equal(calls.at(-1)[1].draft, true)
  assert.equal(calls.at(-1)[1].base, 'main')
  assert.equal(calls.length,4)
  const existing = async path => path.includes('pulls?') ? [{html_url:'same'}] : main
  assert.equal((await draft(cwd,repo,existing,updated)).existing,'same')
})
