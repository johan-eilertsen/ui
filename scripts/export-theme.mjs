import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

export function swiftTheme(css) {
  const roles = new Map([...css.matchAll(/--([a-z-]+):\s*([^;]+);/g)].map(([, key, value]) => [key, value.trim()]))
  const identifier = key => key.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
  const lines = ['import SwiftUI', '', 'public enum AssemblyTheme {']
  const emitted = new Set()
  for (const [key, value] of roles) {
    const name = identifier(key)
    const alias = value.match(/^var\(--([a-z-]+)\)$/)
    const dimension = value.match(/^([.\d]+)(rem|ms)$/)
    const bound = value.match(/^max\((\d+)px, ([.\d]+)rem\)$/)
    let expression
    if (alias && emitted.has(alias[1])) expression = identifier(alias[1])
    else if (/^#[0-9a-f]{6}$/i.test(value)) {
      const [r, g, b] = value.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255)
      expression = 'Color(.sRGB, red: '+r+', green: '+g+', blue: '+b+', opacity: 1)'
    } else if (dimension) expression = dimension[2] === 'ms' ? String(Number(dimension[1]) / 1000) : 'CGFloat('+Number(dimension[1]) * 16+')'
    else if (bound) expression = 'max(CGFloat('+Number(bound[1])+'), CGFloat('+Number(bound[2]) * 16+'))'
    else if (key.startsWith('font-')) expression = JSON.stringify(value.split(',')[0].replaceAll('"', ''))
    else if (/^\d+\.\d+$/.test(value)) expression = String(Number(value))
    else throw new Error('Unsupported role '+key)
    emitted.add(key)
    lines.push('    public static let '+name+' = '+expression)
  }
  if (!emitted.has('background') || !emitted.has('control-height')) throw new Error('Incomplete theme')
  return [...lines, '}', ''].join('\n')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  process.stdout.write(swiftTheme(await readFile(new URL('../standard/portfolio.css', import.meta.url), 'utf8')))
}
