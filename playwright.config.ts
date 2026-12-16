import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  use: { baseURL },
  projects: [
    { name: 'android', use: devices['Pixel 7'] },
    // WebKit is the engine behind Safari. Close to an iPhone, but not a replacement for one.
    { name: 'iphone', use: devices['iPhone 15'] },
  ],
  webServer: {
    // The real build: the service worker does not exist in the dev server.
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
