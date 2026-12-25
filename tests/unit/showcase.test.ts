// L422 — the showcase hub exists only in a demo build, and every card's proof names a test file that exists.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import cfg from '../../config/showcase.v0.json';
import { demoRequests, showcaseOn } from '../../src/lib/server/showcase';

describe('demo-only switch', () => {
  it('off in a normal build: no SHOWCASE, or SHOWCASE without the demo rules mode', () => {
    expect(showcaseOn({})).toBe(false);
    expect(showcaseOn({ SHOWCASE: 'on' })).toBe(false);
    expect(showcaseOn({ SHOWCASE: 'on', CLINICAL_RULES_MODE: 'enforce' })).toBe(false);
    expect(showcaseOn({ CLINICAL_RULES_MODE: 'demo' })).toBe(false);
    expect(showcaseOn({ SHOWCASE: 'yes', CLINICAL_RULES_MODE: 'demo' })).toBe(false);
  });
  it('on only with both switches', () => expect(showcaseOn({ SHOWCASE: 'on', CLINICAL_RULES_MODE: 'demo' })).toBe(true));
});

describe('cards', () => {
  const cards = cfg.groups.flatMap((g) => g.cards);
  it('every card has an allowed status, a Try it address on this app, and an account', () => {
    for (const c of cards) {
      expect(['WORKS', 'PARTLY', 'ON THE FIRE']).toContain(c.status);
      expect(c.try.startsWith('/')).toBe(true);
      expect(c.account.length).toBeGreaterThan(2);
    }
  });
  it('a WORKS card names at least one test file, and every named test file exists', () => {
    for (const c of cards) {
      const files = [...c.test.matchAll(/([a-z0-9/-]+\.(spec|test)\.ts)/g)].map((m) => m[1]);
      if (c.status === 'WORKS') expect(files.length, c.title).toBeGreaterThan(0);
      for (const f of files) {
        const p = f.includes('/') ? `tests/${f}` : fs.existsSync(`tests/e2e/${f}`) ? `tests/e2e/${f}` : `tests/unit/${f}`;
        expect(fs.existsSync(p), `${c.title}: ${p}`).toBe(true);
      }
    }
  });
  it('no passphrase and no phone number on any card', () => {
    expect(JSON.stringify(cfg)).not.toMatch(/passphrase [A-Za-z0-9_-]{8,}|\b0\d{2} ?\d{3} ?\d{4}\b/);
  });
});

describe('X-29: when a help request is a demo request', () => {
  it('only on the demo rules with no real alerts: never on a live site, never where a real alert goes out', () => {
    expect(demoRequests({ CLINICAL_RULES_MODE: 'demo' })).toBe(true);
    expect(demoRequests({ CLINICAL_RULES_MODE: 'demo', ALERT_SENDER: 'fake' })).toBe(true);
    expect(demoRequests({ CLINICAL_RULES_MODE: 'demo', ALERT_SENDER: 'push' })).toBe(false);
    expect(demoRequests({ CLINICAL_RULES_MODE: 'enforce', ALERT_SENDER: 'none' })).toBe(false);
    expect(demoRequests({})).toBe(false);
  });
});
