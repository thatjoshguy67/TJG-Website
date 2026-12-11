import { defineConfig } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';
export default defineConfig({ testDir: '.', testMatch: 'post-outline.spec.ts', timeout: 30000, workers: 1,
  outputDir: path.join(os.tmpdir(), `tjg-post-outline-results-${process.pid}`),
  use: { browserName: 'chromium', channel: process.env.CI ? undefined : 'chrome', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
});
