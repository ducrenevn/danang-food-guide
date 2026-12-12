const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests/browser', fullyParallel: true, workers: 3, retries: 0,
  timeout: 45000, expect: { timeout: 7000 },
  // On CI the github reporter also writes each failure as a check-run annotation, which is readable without log access.
  reporter: [['list'], ...(process.env.CI ? [['github']] : []), ['html', { open: 'never', outputFolder: 'artifacts/browser-report' }]],
  outputDir: 'artifacts/browser-results',
  use: { baseURL: 'http://127.0.0.1:8018', viewport: { width: 1366, height: 768 }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 }, launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {} } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1366, height: 768 } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1366, height: 768 } } }
  ],
  webServer: { command: 'python3 -m http.server 8018 --bind 127.0.0.1', url: 'http://127.0.0.1:8018/pilot/', reuseExistingServer: !process.env.CI, timeout: 10000 }
});
