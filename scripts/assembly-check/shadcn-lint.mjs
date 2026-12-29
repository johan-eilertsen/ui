import { readFile } from 'node:fs/promises'
import { readFileSync as readFileFromDisk } from 'node:fs'
import { createRequire as nodeCreateRequire, registerHooks } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isMainThread } from 'node:worker_threads'
import postcss from 'postcss'
import selectorParser from 'postcss-selector-parser'

const require = nodeCreateRequire(import.meta.url)
const pluginURL = pathToFileURL(require.resolve('@shadcn/lint')).href
const workerURL = new URL('./tailwind-worker.js', pluginURL).href
const workerHelpers = new URL('./similar.js', workerURL).href
const pinnedCn = nodeCreateRequire(pluginURL).resolve('cn/config')
const pinnedParser = require.resolve('@typescript-eslint/parser')
let entryForLint

export function createRequire(from) {
  const load = (id) => {
    if (isMainThread && (id === pinnedCn || from === pluginURL && id === '@typescript-eslint/parser')) {
      return require(id === pinnedCn ? pinnedCn : pinnedParser)
    }
    throw new Error(`Assembly lint does not load project modules: ${id}`)
  }
  load.resolve = (id) => {
    if (isMainThread && id === 'cn/config') return pinnedCn
    if (!isMainThread && id === 'tailwindcss') return import.meta.filename
    throw new Error(`Assembly lint does not resolve project modules: ${id}`)
  }
  return load
}

export * from 'node:fs'
export function readFileSync(path, ...options) {
  return entryForLint?.path === path ? entryForLint.text : readFileFromDisk(path, ...options)
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'node:module' && (context.parentURL === pluginURL || context.parentURL === workerURL) ||
      specifier === 'node:fs' && context.parentURL === workerHelpers) {
      return nextResolve(import.meta.url, context)
    }
    if (!isMainThread && context.parentURL === workerURL &&
      !specifier.startsWith('node:') && new URL(specifier, workerURL).href !== workerHelpers && specifier !== import.meta.url) {
      throw new Error(`Assembly Tailwind does not load project modules: ${specifier}`)
    }
    return nextResolve(specifier, context)
  },
})

export async function __unstable__loadDesignSystem(css, options) {
  const { __unstable__loadDesignSystem: load } = await import('tailwindcss')
  return load(css, {
    ...options,
    loadModule(id) { throw new Error(`Assembly Tailwind does not load project modules: ${id}`) },
  })
}

const files = ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}']
const ruleNames = ['no-restyle', 'no-raw-colors', 'no-arbitrary-values', 'no-inline-styles', 'no-unknown-classes', 'require-static-classes']
const restyleAdvice = new Set(['declaredClass', 'unclassifiedClass', 'appearanceClassViaWrapper', 'spacingClassViaWrapperWithSizes', 'spacingClassViaWrapperNoSizes'])

function deliberateOverride(finding, lines) {
  if (finding.message.startsWith('"bg-transparent" is not allowed on <Alert>:')) return true
  if (!/^"py-(?:1|4)" is not allowed on <Button>:/.test(finding.message) || finding.line !== finding.endLine) return false
  const literal = lines[finding.line - 1]?.slice(finding.column - 1, finding.endColumn - 1)
  return /(?:^|["'`\s])h-auto(?:["'`\s]|$)/.test(literal ?? '')
}

function classify(finding, lines) {
  const { ruleId, messageId, fatal, message } = finding
  const rule = ruleId?.replace('shadcn/', '')
  if (fatal || rule && !messageId || !rule && !message.includes('has no effect')) return { hard: true, message }
  if (rule === 'no-inline-styles') return { hard: true, message }
  if (rule === 'no-unknown-classes') {
    const token = reportedClass(message)
    return { hard: false, message: `${token ? `"${token}" is` : 'This class is'} not recognized by Tailwind. Check whether it comes from local CSS before changing it.` }
  }
  if (rule === 'no-restyle') {
    const [summary] = message.split(/ (?:Use|Add|For space|Fix the spelling)\b/)
    const deliberate = deliberateOverride(finding, lines)
    const hard = !deliberate && !restyleAdvice.has(messageId)
    const wording = hard ? `${summary} Use the published component props or put layout on a wrapper.`
      : deliberate ? `${summary} If this override is intentional, verify the result in the browser.` : summary
    return { hard, message: wording }
  }
  return { hard: false, message }
}

// A matching selector is evidence of a local name, not proof of load order.
function localClasses(styles) {
  const classes = new Set()
  for (const [file, text] of styles) {
    if (file.endsWith('.module.css')) continue
    postcss.parse(text, { from: file }).walkRules(({ selector, nodes }) => {
      if (!nodes.some((node) => node.type === 'decl' || node.name === 'apply')) return
      let tree
      try { tree = selectorParser().astSync(selector) } catch { return }
      tree.walkClasses((node) => {
        if (node.parent?.parent?.type === 'root') classes.add(node.value)
      })
    })
  }
  return classes
}

async function run({ css, sources, styles = [] }) {
  const local = localClasses(styles)
  const matched = new Map()
  const stylesheet = postcss.parse(await readFile(css, 'utf8'), { from: css })
  const utilities = stylesheet.nodes.filter(({ type, name, params, nodes }) =>
    type === 'atrule' && name === 'tailwind' && params === 'utilities' && !nodes)
  if (utilities.length) {
    for (const directive of utilities) directive.replaceWith(postcss.atRule({ name: 'import', params: '"tailwindcss/utilities.css"' }))
    entryForLint = { path: resolve(css), text: stylesheet.toString() }
  }
  const [{ Linter }, parser, { plugin, project }] = await Promise.all([
    import('eslint'), import('@typescript-eslint/parser'), import('@shadcn/lint'),
  ])
  const cwd = process.cwd()
  const linter = new Linter({ cwd })
  const rules = Object.fromEntries(ruleNames.map((name) => [`shadcn/${name}`, 'error']))
  rules['shadcn/no-restyle'] = ['error', {
    allow: ['layout'],
    contracts: [{ pattern: '^AlertDescription$', allow: ['layout', 'gap-*'] }],
  }]
  const config = [{
    files,
    languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { shadcn: plugin },
    rules,
  }]
  const warnings = new Set()
  const warn = console.warn
  console.warn = (message, ...details) => {
    if (typeof message === 'string' && message.startsWith('[@shadcn/lint]')) warnings.add(message)
    else warn(message, ...details)
  }
  const problems = new Set()
  const advice = new Set()
  const verify = (text, filename) => linter.verify(text, config, { filename, allowInlineConfig: false })
  try {
    const probeFile = resolve(cwd, 'assembly-tailwind-check.tsx')
    const probeClass = 'assembly-unrecognized-variant-92ce:p-4'
    const probe = verify(`<div className="${probeClass}" />`, probeFile)
    if (!probe.some(({ ruleId, message }) => ruleId === 'shadcn/no-unknown-classes' && message.includes(probeClass)) ||
      project.themeFileFor(probeFile) !== resolve(cwd, css)) {
      problems.add(`${css}: expected a working Tailwind 4 design system for @shadcn/lint.`)
    }
    for (const [path, text] of sources) {
      const filename = resolve(cwd, path)
      if (project.projectFor(filename)?.file !== resolve(cwd, 'components.json')) {
        problems.add(`${path}: expected the same root components.json for all checked sources.`)
        continue
      }
      const messages = verify(text, filename)
      const lines = text.split(/\r?\n/)
      const unknown = new Set(messages.filter(({ ruleId }) => ruleId === 'shadcn/no-unknown-classes').map(findingKey))
      const ranked = [...messages].sort((a, b) => Number(b.ruleId === 'shadcn/no-restyle') - Number(a.ruleId === 'shadcn/no-restyle'))
      const reported = new Set()
      for (const finding of ranked) {
        const key = findingKey(finding)
        if (reported.has(key)) continue
        const { message, hard } = classify(finding, lines)
        const uncertain = finding.ruleId === 'shadcn/no-restyle' && unknown.has(key)
        const rule = finding.ruleId ?? 'eslint'
        if (rule === 'shadcn/no-unknown-classes' && local.has(reportedClass(finding.message))) {
          matched.set(path, (matched.get(path) ?? 0) + 1)
          if (process.env.ASSEMBLY_LINT_VERBOSE !== '1') {
            reported.add(key)
            continue
          }
        }
        const entry = `${path}:${finding.line ?? 1}:${finding.column ?? 1}: ${hard && !uncertain ? '' : 'advice: '}[${rule}] ${message}`
        if (hard && !uncertain) problems.add(entry)
        else advice.add(entry)
        reported.add(key)
      }
    }
  } finally {
    console.warn = warn
  }
  for (const message of advice) warn(message)
  if (matched.size) {
    const count = [...matched.values()].reduce((a, b) => a + b, 0)
    warn(`Assembly: ${count} Tailwind-unknown occurrences in ${matched.size} files match local CSS selectors. Verify stylesheet loading. Set ASSEMBLY_LINT_VERBOSE=1 for locations.`)
  }
  for (const message of [...warnings, ...problems]) console.error(message)
  return warnings.size || problems.size ? 1 : 0
}

const reportedClass = (message) => /^"([^"]+)"/.exec(message)?.[1]

function findingKey({ line, column, ruleId, message }) {
  const token = ruleId === 'shadcn/no-inline-styles' ? null : reportedClass(message)
  return `${line}:${column}:${token ?? ruleId}`
}

async function main() {
  let input = ''
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) input += chunk
  return run(JSON.parse(input))
}

if (isMainThread && process.argv[1] === import.meta.filename) {
  process.exitCode = 1
  main().then((code) => { process.exitCode = code }, (error) => { console.error(error) })
}
