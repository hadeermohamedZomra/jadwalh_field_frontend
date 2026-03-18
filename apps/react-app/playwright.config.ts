/**
 * Playwright E2E config.
 *
 * Why tests can feel slow:
 * - Each test that uses authenticatedPage does: inject auth → reload → navigate.
 * - With 1 worker (e.g. in CI), 29 tests run one-by-one (~30–60s each → 15–30 min total).
 * - Local runs use multiple workers (parallel) unless workers is overridden.
 */
import { defineConfig, devices } from '@playwright/test'

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  /** Local: use half of CPU cores (faster). CI: 1 worker for stability. */
  workers: process.env.CI ? 1 : undefined,
  /** Default 30s per test; increase only if needed for slow flows. */
  timeout: 60_000,
  reporter: 'html',

  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'on-first-retry',
    /** Avoid long waits for navigation/selectors; fail fast. */
    actionTimeout: 15_000,
  },

  webServer: process.env.PLAYWRIGHT_SKIP_WEB_SERVER
    ? undefined
    : {
        command: 'npm run dev',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'safari', use: { ...devices['Desktop Safari'] } },
  ],
})
