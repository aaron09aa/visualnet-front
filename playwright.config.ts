import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4178', channel: process.env.CI ? 'chromium' : 'msedge', serviceWorkers: 'block' },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4178 --strictPort',
    url: 'http://127.0.0.1:4178',
    env: {
      VITE_SUPABASE_URL: 'https://visualnet-test.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'test-public-key',
      VITE_EMAILJS_SERVICE_ID: 'service_test',
      VITE_EMAILJS_TEMPLATE_ID: 'template_test',
      VITE_EMAILJS_REPLY_TEMPLATE_ID: 'template_reply_test',
      VITE_EMAILJS_PUBLIC_KEY: 'test-key',
      VITE_API_URL: 'http://127.0.0.1:4178',
    },
  },
});
