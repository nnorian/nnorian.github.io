import { defineConfig, devices } from '@playwright/test';

// E2E checks against production builds (05-spec §9 M11). Run `npm run build` first.
// - "site": the real build (dist/ on 4329)
// - "fixtures": a build from tests/fixtures/ (dist-fixtures/ on 4331)
// Both use tests/serve-static.ts: `astro preview` runs one locked instance per project.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'] },
  projects: [
    {
      name: 'site',
      testIgnore: /\.fixtures\.spec\.ts$/,
      use: { baseURL: 'http://localhost:4329' },
    },
    {
      name: 'fixtures',
      testMatch: /\.fixtures\.spec\.ts$/,
      use: { baseURL: 'http://localhost:4331' },
    },
  ],
  webServer: [
    {
      command: 'node tests/serve-static.ts dist 4329',
      url: 'http://localhost:4329/',
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command:
        'ACHIEVEMENTS_FILE=tests/fixtures/achievements.yaml WRITEUPS_DIR=tests/fixtures/writeups CONTACT_FORM=true npx astro build --outDir dist-fixtures && node tests/serve-static.ts dist-fixtures 4331',
      url: 'http://localhost:4331/',
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
