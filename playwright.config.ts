import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173/ui/'
const chrome = process.env.PLAYWRIGHT_CHROME === '1' ? 'chrome' : undefined

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL, channel: chrome, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: { command: 'node scripts/serve-pages.mjs 4173', url: baseURL, reuseExistingServer: false },
})
