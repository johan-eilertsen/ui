import { defineConfig } from '@playwright/test'

const localMac = process.platform === 'darwin' && process.env.GITHUB_ACTIONS !== 'true'

export default defineConfig({
  ...(localMac && {
    globalSetup: './scripts/mac-browser-workers.mjs',
    metadata: { macBrowserWorkers: 1 },
  }),
  testDir: './tests',
  testMatch: 'catalog.visual.ts',
  outputDir: 'test-results/catalog-visual',
  snapshotPathTemplate: '{testDir}/../test-results/catalog-visual-reference/{testName}/{arg}{ext}',
  updateSnapshots: 'none',
  workers: 1,
  use: {
    deviceScaleFactor: 1,
    locale: 'en-US',
    colorScheme: 'light',
    reducedMotion: 'reduce',
  },
})
