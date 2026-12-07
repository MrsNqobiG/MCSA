import { defineConfig } from '@playwright/test';

/**
 * L430: the evidence recordings (tests/evidence). Each spec starts and stops the real production server itself
 * (`node build/index.js`, http://localhost:4195, database mcsa_demo_evtest) and records video per browser window,
 * phone-sized for member screens and desktop-sized for staff (tests/evidence/rec.ts). Slowed so a person can follow.
 * Run with: sh scripts/dev/evidence-record.sh
 */
export default defineConfig({
  testDir: 'tests/evidence',
  timeout: 600_000,
  retries: 0,
  workers: 1,
  outputDir: 'test-results/evidence',
  reporter: [
    ['list'],
    ['json', { outputFile: 'docs/evidence/2026-11-11/reports/recordings.json' }],
    ['html', { outputFolder: 'docs/evidence/2026-11-11/reports/recordings-html', open: 'never' }]
  ],
  use: {
    launchOptions: { slowMo: Number(process.env.EVIDENCE_SLOWMO ?? 250) },
    trace: 'off', // a trace would hold typed passphrases; the videos show only what is on screen
    screenshot: 'off'
  }
});
