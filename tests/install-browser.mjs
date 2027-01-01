import { chromium } from '@playwright/test'
import { reserveBrowserWorkers } from '../scripts/mac-browser-workers.mjs'

export async function withInstallBrowser(options, run) {
  const release = await reserveBrowserWorkers(1)
  try {
    const browser = await chromium.launch(options)
    try {
      await run(browser)
    } finally {
      await browser.close()
    }
  } finally {
    await release()
  }
}
