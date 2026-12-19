import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { scan } from '../scripts/check-ui.mjs'

const outputs = ['.assembly', '.git', '.next', '.registry-build', '.turbo', '.vite', 'coverage', 'dist', 'out', 'playwright-report', 'test-results']

test('checks source directories independently of output directory names', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ui-scan-'))
  const previous = process.cwd()
  try {
    process.chdir(root)
    const put = async (path, value) => { await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true }); await writeFile(path, value) }
    for (const name of outputs) {
      await put(`${name}/ignored.tsx`, '<input />')
      for (const prefix of ['src', 'src/app']) {
        await put(`${prefix}/${name}/invalid.tsx`, '<input />')
        await put(`${prefix}/${name}/invalid.css`, '.x { padding: 17px; }')
        await put(`${prefix}/${name}/valid.tsx`, '<div />')
      }
    }
    await put('src/app/neighbor.tsx', '<input />')
    for (const prefix of ['node_modules', 'src/node_modules', 'src/app/node_modules']) await put(`${prefix}/ignored.tsx`, '<input />')
    await symlink('neighbor.tsx', 'src/app/link.tsx')
    for (const entry of ['.', 'src']) {
      const { problems } = await scan(entry)
      for (const name of outputs) for (const prefix of ['src', 'src/app']) for (const ext of ['tsx', 'css']) assert.ok(problems.some((p) => p.startsWith(`${prefix}/${name}/invalid.${ext}:`)), `${entry}: ${prefix}/${name}/${ext}`)
      assert.ok(problems.some((p) => p.startsWith('src/app/neighbor.tsx:')))
      assert.ok(problems.some((p) => p.includes('src/app/link.tsx: symbolic links')))
      assert.ok(!problems.some((p) => /node_modules|ignored|\/valid\.tsx/.test(p)))
    }
  } finally { process.chdir(previous); await rm(root, { recursive: true, force: true }) }
})
