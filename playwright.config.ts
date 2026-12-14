import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:8795';
export default defineConfig({
  testDir: './tests',
  workers: 2,
  use: { baseURL, browserName: 'chromium' },
  webServer: {
    command: 'pnpm exec wrangler dev --local --ip 127.0.0.1 --port 8795 --inspector-port 0',
    url: baseURL,
    timeout: 60000,
    env: { WRANGLER_SEND_METRICS: 'false' },
  },
});
