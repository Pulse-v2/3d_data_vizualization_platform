import { defineConfig, devices } from '@playwright/test'

const PORT = 4173

const browser = {
  ...devices['Desktop Chrome'],
  viewport: { width: 1440, height: 900 },
  // Headless Chromium has no GPU; SwiftShader provides software WebGL.
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Every dashboard test renders WebGL in software (SwiftShader), which uses every core:
  // two browsers at once starve each other (pages freeze for tens of seconds). One at a
  // time is both faster per test and deterministic.
  workers: 1,
  // Scene and chart chunks load lazily and render on the CPU; give them time under load.
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: /benchmark\.spec\.ts/,
      use: browser,
    },
    {
      // Measures speed and saturates the CPU on purpose: runs alone, after everything else.
      name: 'benchmark',
      testMatch: /benchmark\.spec\.ts/,
      dependencies: ['chromium'],
      use: browser,
    },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
