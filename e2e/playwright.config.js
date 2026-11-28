const { defineConfig, devices } = require('../client/node_modules/@playwright/test');

module.exports = defineConfig({
  testDir: './',
  timeout: 30000,
  fullyParallel: false,
  reporter: [['list'], ['json', { outputFile: 'e2e-report.json' }]],
  use: {
    baseURL: process.env.CLIENT_URL || 'http://localhost:5173',
    headless: true,
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
    video: 'off',
  },
  webServer: {
    command: 'npm --prefix client run dev -- --port 5173 --host 127.0.0.1',
    port: 5173,
    reuseExistingServer: true,
    timeout: 30000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
