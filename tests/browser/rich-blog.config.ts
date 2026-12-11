import { defineConfig } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';
export default defineConfig({ testDir: '.', testMatch: 'rich-blog.spec.ts', timeout: 30000, workers: 1,
  outputDir: path.join(os.tmpdir(), `tjg-rich-blog-results-${process.pid}`),
  use: { browserName: 'chromium', channel: process.env.CI ? undefined : 'chrome', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
});
