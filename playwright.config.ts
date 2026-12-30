import { defineConfig, devices } from '@playwright/test';

// Optional end-to-end smoke tests. Run `npm run build` first.
// In environments with a preinstalled Chromium, set PLAYWRIGHT_CHROMIUM_PATH.
// They run in Chromium; set E2E_BROWSER=firefox or E2E_BROWSER=webkit (the engine of Safari) for another
// browser, after `npx playwright install firefox webkit`. CI runs all three.
const desktop = { viewport: { width: 1280, height: 900 } };
const PROJECTS = {
  chromium: [
    { name: 'desktop', use: desktop },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  // Playwright has no phone emulation for Firefox.
  firefox: [{ name: 'firefox', use: { ...desktop, browserName: 'firefox' as const } }],
  webkit: [
    { name: 'webkit', use: { ...desktop, browserName: 'webkit' as const } },
    { name: 'webkit-iphone', use: { ...devices['iPhone 15'] } },
  ],
};
const browser = (process.env.E2E_BROWSER || 'chromium') as keyof typeof PROJECTS;
if (!(browser in PROJECTS)) throw new Error(`E2E_BROWSER must be one of ${Object.keys(PROJECTS).join(', ')}`);

export default defineConfig({
  testDir: './e2e',
  // In CI: fail on a stray test.only, keep an HTML report for the failure artifact, and do not retry,
  // so flaky tests stay visible instead of passing on a second attempt.
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    launchOptions: browser === 'chromium' && process.env.PLAYWRIGHT_CHROMIUM_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
      : {},
  },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort --host 127.0.0.1',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
  },
  projects: PROJECTS[browser],
});
