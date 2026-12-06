import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

/** L654 (gate 4): the clinician's sign-off sheet is the build's own words and the real longest wait, never a hand copy. */
describe('the clinician sign-off sheet', () => {
  it('matches the build exactly', () => {
    expect(() => execFileSync(process.execPath, ['tools/copy-for-clinician.mjs', '--check'], { stdio: 'pipe' })).not.toThrow();
  });
  it('states the real waits, read from the code itself: one wait, and the most in all after "Try once more"', () => {
    const cfg = JSON.parse(fs.readFileSync('config/crisis-retry.v0.json', 'utf8'));
    const app = fs.readFileSync('src/lib/MockupApp.svelte', 'utf8');
    expect(app).toContain('const HELP_FIRST_WAIT_MS = crisisRetry.attemptTimeoutMs + 1000;');
    const flush = Number(app.match(/const HELP_FLUSH_WAIT_MS = (\d+);/)![1]);
    const api = Number(app.match(/setTimeout\(\(\) => ctrl\.abort\(\), (\d+)\)/)![1]);
    const one = cfg.attemptTimeoutMs + 1000 + flush;
    const sheet = fs.readFileSync('docs/review/copy-for-clinician-2026-11-29.md', 'utf8');
    expect(sheet).toContain(`at most ${Math.round(one / 1000)} seconds ("One moment.")`);
    expect(sheet).toContain(`at most ${Math.round((2 * one + flush + 2 * api) / 1000)} seconds in all`);
  });
});
