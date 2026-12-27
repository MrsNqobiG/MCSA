import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { room, signupLimit } from '../../scripts/audit/e2e-signups.mjs';

/** L765: past half the limit, one slow answer from the shared count refuses one sign-up and one test fails at random. */
const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
const pw = fs.readFileSync('playwright.config.ts', 'utf8');

describe('sign-ups on one test server stay clear of the halved limit', () => {
  it('reads the live limit from the route, which stays 60 an hour', () => { expect(signupLimit()).toBe(60); });
  it('stops at 80% of the halved limit, and when it finds no count', () => {
    expect(room(240, 10).ok).toBe(true); expect(room(241, 10).ok).toBe(false);
    expect(room(480, 20).ok).toBe(true); expect(room(481, 20).ok).toBe(false);
    expect(room(null, 20).ok).toBe(false);
  });
  it('CI runs it after the browser tests, with the same scale the test server has', () => {
    expect(ci.indexOf('node scripts/audit/e2e-signups.mjs')).toBeGreaterThan(ci.indexOf('npx playwright test --project'));
    const scale = ci.match(/RATE_LIMIT_MULTIPLIER: '(\d+)'/)![1];
    expect(pw.match(/RATE_LIMIT_MULTIPLIER: '(\d+)'/)![1]).toBe(scale);
  });
});
