import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/production',
  use: { baseURL: 'http://127.0.0.1:4180', channel: process.env.CI ? 'chromium' : 'msedge', serviceWorkers: 'block' },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4180 --strictPort',
    url: 'http://127.0.0.1:4180',
  },
});
