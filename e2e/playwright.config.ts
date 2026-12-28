import { defineConfig, devices } from '@playwright/test';

/** Always the local site: these tests create accounts and recipes, and never touch real data. */
const SITE = 'http://localhost:4200';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  // `artisan serve` is a development server: with more browsers at once it is what gets slow.
  workers: 2,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: SITE,
    locale: 'es-MX',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'celular',
      // The narrowest screen of docs/PLAN.md, section 7.
      use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } },
    },
    {
      name: 'escritorio',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  // Uses the servers that are already running, or starts them.
  webServer: [
    {
      // The site asks for several things at once, and one PHP process answers them one by one.
      command: 'scripts/php.sh env PHP_CLI_SERVER_WORKERS=4 php artisan serve --no-reload',
      cwd: '..',
      url: 'http://127.0.0.1:8000/api/health',
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: 'npm --prefix frontend start',
      cwd: '..',
      url: SITE,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
