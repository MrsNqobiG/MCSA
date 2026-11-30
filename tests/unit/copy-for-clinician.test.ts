import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

/** L654 (gate 4): the clinician's sign-off sheet is the build's own words and the real longest wait, never a hand copy. */
describe('the clinician sign-off sheet', () => {
  it('matches the build exactly', () => {
    expect(() => execFileSync(process.execPath, ['tools/copy-for-clinician.mjs', '--check'], { stdio: 'pipe' })).not.toThrow();
  });
  it('states the real longest wait: one attempt\'s limit + 1 s + one bounded try of the kept copy', () => {
    const cfg = JSON.parse(fs.readFileSync('config/crisis-retry.v0.json', 'utf8'));
    const flush = Number(fs.readFileSync('src/lib/MockupApp.svelte', 'utf8').match(/const HELP_FLUSH_WAIT_MS = (\d+);/)![1]);
    const sheet = fs.readFileSync('docs/review/copy-for-clinician-2026-11-29.md', 'utf8');
    expect(sheet).toContain(`at most ${Math.round((cfg.attemptTimeoutMs + 1000 + flush) / 1000)} seconds`);
  });
});
