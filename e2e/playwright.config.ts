import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const external = Boolean(process.env.PLAYWRIGHT_BASE_URL);
const root = path.resolve(__dirname, '..');
const localPort = Number(process.env.PLAYWRIGHT_PORT || 4321);

export default defineConfig({
  testDir: './tests',
  timeout: external ? 120_000 : 45_000,
  expect: { timeout: external ? 20_000 : 8_000 },
  fullyParallel: !external,
  retries: external ? 1 : 0,
  workers: external ? 1 : undefined,
  reporter: 'list',
  globalSetup: external ? './global-setup.ts' : undefined,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${localPort}`,
    trace: 'on-first-retry',
    navigationTimeout: external ? 90_000 : 25_000,
    screenshot: 'only-on-failure',
  },
  webServer: external
    ? undefined
    : {
        command: `PORT=${localPort} node scripts/e2e-server.mjs`,
        cwd: root,
        url: `http://127.0.0.1:${localPort}/api/health`,
        reuseExistingServer: false,
        timeout: 180_000,
      },
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'firefox-desktop',
      use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'webkit-desktop',
      use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'chromium-mobile',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'webkit-mobile',
      use: { ...devices['iPhone 13'] },
    },
    {
      name: 'firefox-mobile',
      use: {
        browserName: 'firefox',
        viewport: { width: 390, height: 844 },
        userAgent: devices['iPhone 13'].userAgent,
        deviceScaleFactor: 3,
        hasTouch: true,
      },
    },
  ],
});
