import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const approvedPrimitives = new Set(['badge.tsx', 'button.tsx', 'select.tsx'])
const nativeFields = /^(input|select|textarea|option|optgroup|datalist)$/
const primitiveLibraries = /^(@base-ui\/react(?:\/|$)|@radix-ui\/|radix-ui(?:\/|$)|cmdk(?:\/|$))/
const arbitrarySpacing = /(?:^|:)(?:-?(?:[mp][trblxyse]?|gap(?:-[xy])?|space-[xy]|size|(?:min-|max-)?[wh]|inset(?:-[xy])?|top|right|bottom|left|start|end)-[\[(]|\[(?:margin|padding|gap|inset|(?:min-|max-)?(?:width|height))[^:]*:)/
const overlaySpacing = /^space-[xy]-/
const layoutProperties = /(?:^|[;{])\s*((?:margin|padding|inset)(?:-[\w-]+)?|(?:row-|column-)?gap)\s*:\s*([^;{}]+)/gm

export function uiViolations(path, text) {
  if (path.startsWith('src/components/ui/')) {
    return approvedPrimitives.has(path.slice('src/components/ui/'.length)) ? [] : ['unapproved UI primitive']
  }
  if (path.endsWith('.css')) {
    return [...text.matchAll(layoutProperties)].flatMap(([, property, value]) =>
      value.trim().split(/\s+(?![^()]*\))/).every((part) => /^(?:0|auto|inherit|var\(--[\w-]+\)|calc\(var\(--spacing\) \* \d+(?:\.\d+)?\))$/.test(part))
        ? [] : [`unapproved CSS spacing: ${property}`])
  }
  const tree = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true)
  const violations = []
  const report = (node, message) => {
    const { line } = tree.getLineAndCharacterOfPosition(node.getStart(tree))
    violations.push(`${line + 1}: ${message}`)
  }
  const checkClasses = (root) => {
    const inspect = (node) => {
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateLiteralToken(node)) {
        if (node.text.split(/\s+/).some((part) => arbitrarySpacing.test(part) || overlaySpacing.test(part))) {
          report(node, 'use shared spacing tokens instead of local spacing overrides')
        }
      }
      ts.forEachChild(node, inspect)
    }
    if (root) inspect(root)
  }
  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier) && primitiveLibraries.test(node.moduleSpecifier.text)) {
      report(node, 'import behavior primitives through components/ui')
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      if (nativeFields.test(node.tagName.getText(tree))) report(node, 'use a shared primitive instead of a native form field')
    }
    if (ts.isJsxAttribute(node) && ts.isIdentifier(node.name)) {
      if (node.name.text === 'style') report(node, 'use shared CSS tokens instead of inline styles')
      if (node.name.text === 'className') checkClasses(node.initializer)
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
  return violations
}

async function scan(dir) {
  const problems = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`
    if (entry.isDirectory()) problems.push(...await scan(path))
    else if (/\.(tsx?|css)$/.test(path)) for (const error of uiViolations(path, await readFile(path, 'utf8'))) problems.push(`${path}: ${error}`)
  }
  return problems
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const problems = await scan('src')
  if (problems.length) throw new Error(problems.join('\n'))
  console.log('UI source checks passed.')
}
