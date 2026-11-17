import { defineConfig, devices } from '@playwright/test';

// E2E checks against the production build (05-spec §9 M11). Run `npm run build` first.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4329',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: 'npx astro preview --port 4329',
    url: 'http://localhost:4329/',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
