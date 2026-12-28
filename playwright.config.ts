import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173/erp-learning-platform/';
const executablePath = process.env.CHROMIUM_PATH;
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  expect: { timeout: 7500 },
  reporter: [['list']],
  use: {
    baseURL,
    ...devices['Desktop Chrome'],
    locale: 'en-US',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...(executablePath ? {launchOptions:{executablePath, args:['--no-sandbox','--disable-dev-shm-usage']}} : {})
  },
  webServer: {
    command: 'npm run build && node tests/e2e/serve-dist.mjs',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 180000,
  }
});
