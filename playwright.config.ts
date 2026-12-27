import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser', timeout: 30000, fullyParallel: false, workers: process.env.CI ? 2 : 1,
  // Report transient browser failures as flaky and fail on a second failure.
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3100',
    trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', channel: process.env.CI ? undefined : 'chrome' } },
    { name: 'mobile-webkit', testMatch: ['home-mesh.spec.ts', 'theme-colors.spec.ts', 'sesl-interactions.spec.ts', 'compact-mobile-nav.spec.ts', 'flex-typography.spec.ts', 'icon-motion.spec.ts'], use: {
      browserName: 'webkit', channel: undefined, viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    } },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL ? undefined : [
    { command: 'node tests/browser/fixtures/edge-config.mjs', url: 'http://127.0.0.1:3101/fixture/items' },
    {
      command: 'npm run start -- --port 3100', url: 'http://localhost:3100',
      env: { EDGE_CONFIG: 'http://127.0.0.1:3101/fixture?token=test' },
      reuseExistingServer: !process.env.CI, timeout: 30000,
    },
  ],
});
