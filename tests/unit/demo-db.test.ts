import { describe, it, expect } from 'vitest';
import { generate } from 'otplib';
import { assertDemoName, cleanEnv, demoEnvText, parseEnv, seedLogPath } from '../../tools/demo-db.mjs';

/**
 * L144 — the demo set-up (found by the demo-readiness check, 8 Nov: as written, the runbook could not start). These
 * pin the settings whose absence would break the day. Nothing here connects to a database.
 */
describe('the demo database name', () => {
  for (const bad of ['mcsa', 'mcsa_test', 'mcsa_v2_test', 'postgres', 'production', 'mcsa_demo; DROP DATABASE mcsa', 'MCSA_DEMO', 'demo-db']) {
    it(`refuses ${bad}`, () => { expect(() => assertDemoName(bad)).toThrow(/REFUSED/); });
  }
  it('accepts mcsa_demo', () => { expect(assertDemoName('mcsa_demo')).toBe('mcsa_demo'); });
});

describe('the generated demo environment', () => {
  const vars = parseEnv(demoEnvText('mcsa_demo'));

  it('sets ORIGIN to the address the phone opens, or every form is refused as cross-site', () => {
    expect(vars.ORIGIN).toBe('http://localhost:3000');
    expect(vars.PORT).toBe('3000');
  });
  it('listens on this laptop only, not on the venue network', () => { expect(vars.HOST).toBe('127.0.0.1'); });
  it('every store points at the demo database, none at a test or default one', () => {
    const urls = Object.entries(vars).filter(([k]) => k.startsWith('PG_URL_'));
    expect(urls.map(([k]) => k).sort()).toEqual(['PG_URL_ANALYTICS', 'PG_URL_AUDIT', 'PG_URL_CHANNEL', 'PG_URL_CLINICAL', 'PG_URL_MONITOR', 'PG_URL_OPERATIONAL', 'PG_URL_OWNER']);
    for (const [, u] of urls) expect(new URL(u).pathname).toBe('/mcsa_demo');
  });
  it('has its own audit queue file, so a test run cannot replay events into it', () => {
    expect(vars.AUDIT_QUEUE_PATH).toBe('data/audit-queue-mcsa_demo.jsonl');
  });
  it('runs on unsigned clinical rules openly, in demo mode', () => { expect(vars.CLINICAL_RULES_MODE).toBe('demo'); });
  it('sets no alert sender: the words said aloud are that no phone is alerted', () => { expect(vars.ALERT_SENDER).toBeUndefined(); });
  it('sets no test-only limit, which a production start would refuse', () => { expect(vars.RATE_LIMIT_MULTIPLIER).toBeUndefined(); });
  it('generates fresh secrets of the right shape each time', () => {
    const other = parseEnv(demoEnvText('mcsa_demo'));
    expect(vars.SESSION_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(vars.CLINICAL_FIELD_KEY).toMatch(/^[0-9a-f]{64}$/);
    expect(vars.SEED_MFA_SECRET).toMatch(/^[A-Z2-7]{32}$/);
    expect(other.SESSION_SECRET).not.toBe(vars.SESSION_SECRET);
    expect(other.CLINICAL_FIELD_KEY).not.toBe(vars.CLINICAL_FIELD_KEY);
    expect(other.SEED_MFA_SECRET).not.toBe(vars.SEED_MFA_SECRET);
  });
});

describe('the authenticator key for demo staff', () => {
  it('is one a real authenticator library accepts: a badly sized key would stop every staff sign-in on stage', async () => {
    for (let i = 0; i < 20; i++) {
      const { SEED_MFA_SECRET } = parseEnv(demoEnvText('mcsa_demo'));
      expect(await generate({ secret: SEED_MFA_SECRET })).toMatch(/^[0-9]{6}$/);
    }
  });
});

describe('a shell that has sourced the test helpers cannot redirect the demo', () => {
  it('clears test URLs and test-only settings, so the demo file alone decides', () => {
    const shell = { PATH: 'x', PG_URL_OWNER: 'postgres://t/mcsa_test', PG_URL_CLINICAL: 'postgres://t/mcsa_test', RATE_LIMIT_MULTIPLIER: '10', ALERT_SENDER: 'fake', AI_PROVIDER: 'fake', CI: 'true', NODE_ENV: 'production', DB: 'mcsa_test', SESSION_SECRET: 'test' };
    const env = cleanEnv({ SESSION_SECRET: 'demo', PG_URL_OWNER: 'postgres://d/mcsa_demo' }, shell);
    expect(env).toEqual({ PATH: 'x' });
  });
});

describe('the seed log', () => {
  it('is a .log file in scripts/dev, which git ignores', () => {
    expect(seedLogPath('mcsa_demo').replace(/\\/g, '/')).toBe('scripts/dev/mcsa_demo-seed.log');
  });
});
