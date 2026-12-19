import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { scan, uiViolations } from '../scripts/check-ui.mjs'

const prefix = 'import { Public_Sans as Face, Newsreader } from "next/font/google"; const bodyFont = Face({ subsets: ["latin"] }); const titleFont = Newsreader({ subsets: ["latin"] }); '
const check = (source) => uiViolations('app/layout.tsx', source)

test('recognizes only unshadowed next font value bindings as whole classes', () => {
  for (const expr of ['bodyFont.variable', 'cn(bodyFont.variable, "font-sans")', '`' + '${bodyFont.variable} ${titleFont.variable} font-sans' + '`']) {
    assert.deepEqual(check(`${prefix}<div className={${expr}} />`), [], expr)
  }
  for (const source of [
    '<div className={unknown.variable} />',
    'function Face() {} const bodyFont = Face(); <div className={bodyFont.variable} />',
    'import type { Public_Sans as Face } from "next/font/google"; const bodyFont = Face(); <div className={bodyFont.variable} />',
    `${prefix}function Example(bodyFont) { return <div className={bodyFont.variable} /> }`,
    `${prefix}function Example(Face) { const bodyFont = Face(); return <div className={bodyFont.variable} /> }`,
    `${prefix}<div className={\`\${bodyFont.variable}\${titleFont.variable}\`} />`,
    `${prefix}<div className={\`prefix-\${bodyFont.variable}\`} />`,
    `${prefix}<div className={\`\${bodyFont.variable}-suffix\`} />`,
    `${prefix}<div className={\`\${bodyFont.variable} p-[13px]\`} />`,
    `${prefix}<div className={cn(bodyFont.variable, "p-[13px]")} />`,
    `${prefix}bodyFont.variable = "p-[13px]"; <div className={bodyFont.variable} />`,
    `${prefix}const copy = bodyFont; <div className={bodyFont.variable} />`,
    `${prefix}<div className={cn(bodyFont.variable, \`\${titleFont.variable} p-[13px]\`)} />`,
    `${prefix}function Example(titleFont) { return <div className={\`\${bodyFont.variable} \${titleFont.variable}\`} /> }`,
    'import { Public_Sans as Face } from "other"; const bodyFont = Face(); <div className={bodyFont.variable} />',
    'import { type Public_Sans as Face } from "next/font/google"; const bodyFont = Face(); <div className={bodyFont.variable} />',
    'import { Public_Sans as Face } from "next/font/google"; let bodyFont = Face(); <div className={bodyFont.variable} />',
  ]) assert.notEqual(check(source).length, 0, source)
})

test('allows only byte-exact named vendor CSS and continues scanning neighbors and links', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'vendor-css-'))
  const original = await readFile('node_modules/shadcn/dist/tailwind.css')
  try {
    await mkdir(join(dir, 'src/styles/vendor'), { recursive: true })
    const rel = 'src/styles/vendor/shadcn-4.24.1.css'
    const file = join(dir, rel)
    await writeFile(file, original)
    await writeFile(join(dir, 'src/styles/vendor/shadcn-4.22.1.css'), original)
    assert.deepEqual((await scan(dir)).problems, [])
    await writeFile(file, Buffer.concat([original, Buffer.from('\n/* change */\n')]))
    assert.match((await scan(dir)).problems.join('\n'), /shadcn-4\.24\.1\.css.*drift/i)
    await writeFile(file, original)
    const other = join(dir, 'src/styles/vendor/other.css')
    await writeFile(other, '.sample { padding: 13px }')
    assert.match((await scan(dir)).problems.join('\n'), /other\.css.*spacing/)
    await rm(other)
    const wrong = join(dir, 'src/styles/shadcn-4.24.1.css')
    await writeFile(wrong, original)
    assert.notEqual((await scan(dir)).problems.length, 0)
    await rm(wrong)
    const wrongName = join(dir, 'src/styles/vendor/shadcn-4.24.2.css')
    await writeFile(wrongName, original)
    assert.notEqual((await scan(dir)).problems.length, 0)
    await rm(wrongName)
    await rm(file)
    await symlink(join(dir, 'src/styles/vendor/shadcn-4.22.1.css'), file)
    assert.match((await scan(dir)).problems.join('\n'), /shadcn-4\.24\.1\.css.*symbolic links/)
    await rm(file)
    await writeFile(file, original)
    await symlink(file, other)
    assert.match((await scan(dir)).problems.join('\n'), /other\.css.*symbolic links/)
  } finally { await rm(dir, { recursive: true, force: true }) }
})
