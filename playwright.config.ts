import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against the production build (`vite preview`, with the same
 * security headers as production) plus a dev server wired to a local mock AI provider.
 * Set PW_CHROMIUM_PATH to use an installed Chrome/Chromium instead of Playwright's download.
 */
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;
const MOCK_AI_PORT = 9876;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    acceptDownloads: true,
    launchOptions: { executablePath },
    permissions: ['clipboard-read', 'clipboard-write'],
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 }, launchOptions: { executablePath } } },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], launchOptions: { executablePath } },
      testMatch: /(responsive|mobile)\.spec\.ts/,
    },
  ],
  webServer: [
    { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
    { command: `node tests/e2e/mock-ai-provider.mjs ${MOCK_AI_PORT}`, url: `http://127.0.0.1:${MOCK_AI_PORT}/health`, reuseExistingServer: !process.env.CI },
    {
      command: 'npx vite --port 5179 --strictPort --bypass-lock',
      url: 'http://localhost:5179',
      reuseExistingServer: !process.env.CI,
      env: { OPENAI_API_KEY: 'test-key-not-real', OPENAI_BASE_URL: `http://127.0.0.1:${MOCK_AI_PORT}/v1`, AI_PROVIDER: 'openai', ANTHROPIC_API_KEY: '' },
    },
  ],
});
