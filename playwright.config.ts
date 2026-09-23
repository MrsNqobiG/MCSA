import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000, // L50: a staff sign-in may wait up to 31 s for the next TOTP step (the server refuses a replayed code)
  retries: 0,
  use: {
    baseURL: 'http://localhost:4173'
  },
  webServer: {
    // CI runs against the production build (so the service-worker/offline leg really
    // runs); locally the dev server is lighter on a memory-starved machine.
    command: process.env.CI
      ? 'npm run preview -- --port 4173 --strictPort'
      : 'npm run dev -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 120_000
  }
});
