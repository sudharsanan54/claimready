import { defineConfig, devices } from '@playwright/test'

const live = process.env.SITE_URL

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  use: { baseURL: live ?? 'http://localhost:4173' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: live
    ? undefined
    : { command: 'node tests/e2e/serve.mjs', url: 'http://localhost:4173' },
})
