import { defineConfig, devices } from '@playwright/test';

/**
 * L145: the spoken path, on the real start command, over plain http://localhost:3000, in a phone-sized Chromium. The main
 * suite runs a different setup (vite preview over HTTPS on 4173), so nothing else proves this one. The spec starts and
 * STOPS the real server itself, because "no server" is what is said aloud. Run with: sh scripts/dev/demo-rehearse.sh
 * It uses its own database (mcsa_demo_dryrun_test), never mcsa_demo.
 */
export default defineConfig({
  testDir: 'tests/demo',
  testMatch: 'spoken-path.spec.ts', // L187: the link proofs in this folder have their own configs and need a live link
  timeout: 240_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:3000', ...devices['Pixel 7'] }
});
