import { defineConfig } from '@playwright/test'

export default defineConfig({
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
