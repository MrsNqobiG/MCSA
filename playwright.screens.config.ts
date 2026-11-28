import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

/**
 * L904: the screen pictures (tests/screens/gallery.spec.ts) — NOT the test suite. Same HTTPS server and database setup
 * as the e2e run (the base config's webServer), one Chromium project at 375 px in light mode, and its own reporter so
 * the e2e skip gate's report (test-results/e2e-report.json) is never overwritten.
 * L904b (quality gate): its own outputDir. Playwright EMPTIES the outputDir when a run starts, and this runs after e2e:
 * sharing test-results would delete the e2e failure context before CI collects it.
 *   npx playwright test --config playwright.screens.config.ts
 */
export default defineConfig({
  ...base,
  testDir: 'tests/screens',
  outputDir: 'test-results-screens',
  reporter: [['list']],
  projects: [
    { name: 'screens', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 }, colorScheme: 'light', navigationTimeout: 30_000, actionTimeout: 30_000, launchOptions: { args: ['--ignore-certificate-errors'] } } }
  ]
});
