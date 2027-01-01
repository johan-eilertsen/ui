import { defineConfig } from '@playwright/test'
import base from './playwright.config'

export default defineConfig({
  ...base,
  testMatch: 'patterns.matrix.ts',
  outputDir: '.openclaw/pattern-results',
  workers: 1,
  metadata: { ...base.metadata, macBrowserWorkers: 1 },
  webServer: { command: 'node scripts/serve-pages.mjs 4187', url: 'http://127.0.0.1:4187/' },
  use: { actionTimeout: 5000, baseURL: 'http://127.0.0.1:4187/', trace: 'retain-on-failure' },
  projects: ['chromium', 'webkit'].map(name => ({ name, use: { browserName: name as 'chromium' | 'webkit' } })),
})
