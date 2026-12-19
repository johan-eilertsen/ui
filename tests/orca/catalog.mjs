import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, stat } from 'node:fs/promises'
import { setTimeout } from 'node:timers/promises'
import { expect, firefox } from '@playwright/test'
import { servePages } from '../../scripts/serve-pages.mjs'

export function synthesis(log) {
  const blocks = log.split(/Command sent to output module: \|(SPEAK|CHAR|KEY|SOUND_ICON)\r?\n\| \(1\)/)
  const utterances = []
  for (let i = 1; i < blocks.length; i += 2) {
    if (blocks[i] !== 'SPEAK') continue
    const data = blocks[i + 1]
    const message = data.match(/Command sent to output module: \|([^|]+)\| \(0\)/)
    if (!message?.[1].trim()) continue
    const pcmBytes = [...data.slice(message.index + message[0].length).matchAll(/Got audio: eventually ([1-9]\d*) bytes/g)]
      .reduce((sum, [, bytes]) => sum + Number(bytes), 0)
    utterances.push({ text: message[1].trim(), pcmBytes })
  }
  return utterances
}

export function heard(utterances, words) {
  const text = utterances.filter(({ pcmBytes }) => pcmBytes > 0).map(({ text }) => text).join(' ')
  return words.test(text.toLowerCase().replace(/<[^>]*>/g, ' ').replace(/[^a-z0-9]+/g, ' '))
}

async function run() {
  assert.ok(process.platform === 'linux' && process.env.ORCA_PROBE_DIR, 'Run via tests/orca/session.sh on Linux.')
  const log = `${process.env.ORCA_PROBE_DIR}/speech-dispatcher.log`
  const { server, url } = await servePages()
  const origin = new URL(url).origin
  let browser

  async function observe(phase, action, words) {
    const { size } = await stat(log)
    const start = performance.now()
    let utterances = []
    let matched = false
    try {
      await action()
    } finally {
      do {
        const data = await readFile(log)
        utterances = synthesis(data.subarray(size).toString())
        matched = heard(utterances, words)
        if (matched) break
        await setTimeout(100)
      } while (performance.now() - start < 5000)
      console.log(JSON.stringify({ phase, elapsedMs: Math.round(performance.now() - start), matched, utterances }))
    }
    return matched
  }

  try {
    browser = await firefox.launch({ headless: false, timeout: 15000, firefoxUserPrefs: { 'accessibility.force_disabled': -1 } })
    console.log(`Firefox ${browser.version()}`)
    const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1100, height: 800 }, serviceWorkers: 'block' })
    await context.route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    const page = await context.newPage()
    page.setDefaultTimeout(5000)
    await page.goto(`${url}#note-review`, { timeout: 10000 })
    await expect(page).toHaveTitle('Assembly UI — The component workshop')
    await page.bringToFront()
    execFileSync('xdotool', ['search', '--sync', '--onlyvisible', '--name', '^Assembly UI', 'windowfocus', '--sync'], { timeout: 5000 })

    const review = page.getByRole('region', { name: 'Note review' })
    const search = review.getByRole('searchbox', { name: 'Search notes' })
    const trigger = review.getByRole('button', { name: 'Review note', exact: true })
    const dialog = page.getByRole('dialog', { name: 'Review: Paper grain', exact: true })
    const reviewWords = /\breview note\b/
    await search.fill('paper')
    const triggerSpoken = await observe('review-trigger', async () => {
      await trigger.focus()
      await expect(trigger).toBeFocused()
    }, reviewWords)
    await observe('dialog-name', async () => {
      await page.keyboard.press('Enter')
      await expect(dialog).toBeVisible()
      await expect(dialog.getByRole('button', { name: 'Back to notes' })).toBeFocused()
    }, /\breview paper grain\b/)
    const returnSpoken = await observe('escape-focus-return', async () => {
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(trigger).toBeFocused()
      await expect(search).toHaveValue('paper')
    }, reviewWords)

    const checkStock = page.getByRole('button', { name: 'Check stock', exact: true })
    const stock = page.locator('[role="status"][data-example="stock"]')
    await expect(stock).toHaveText('No stock check has run yet.')
    await observe('stock-trigger', async () => {
      await checkStock.focus()
      await expect(checkStock).toBeFocused()
    }, /\bcheck stock\b/)
    await observe('status-update', async () => {
      await page.keyboard.press('Enter')
      await expect(stock).toHaveText('Twelve sample sheets are ready.')
      await expect(checkStock).toBeFocused()
    }, /\b(?:twelve|12) sample sheets are ready\b/)

    assert.ok(triggerSpoken || returnSpoken, 'No synthesized Orca speech named the catalog’s Review note button.')
  } finally {
    await browser?.close()
    await new Promise((resolve) => server.close(resolve))
  }
}

if (import.meta.main) await run()
