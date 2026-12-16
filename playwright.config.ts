import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser',
  use: { baseURL: process.env.APP_URL ?? 'http://127.0.0.1:4220', headless: true },
  reporter: [['list'], ['html', { open: 'never' }]],
  webServer: process.env.APP_URL ? undefined : { command: 'npm run preview', url: 'http://127.0.0.1:4220', reuseExistingServer: !process.env.CI },
});
