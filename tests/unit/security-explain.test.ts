import { describe, it, expect } from 'vitest';
// @ts-expect-error plain JS core (no types)
import { explain, TEMPLATE_KEYS } from '../../src/lib/server/security/explain.js';
// @ts-expect-error plain JS core (no types)
import { watch, syntheticDay, syntheticAttack, mulberry32 } from '../../src/lib/server/security/anomaly.js';
import cfg from '../../config/security-watch.v0.json';

/**
 * S4 (Amendment 01 §4b, approved 10 Nov; L354): the incident explainer. RULE-BASED TEMPLATES, no LLM, $0.
 * Structured flags and responses become a plain-English timeline: what happened, what was touched, what is still
 * safe, what to do next. Test (§4b): every alert type has a template; a timeline never shows a man's content.
 */
const KINDS = Object.keys(cfg.ceilingPerBucket);
const METHODS = ['ceiling', 'ewma', 'cusum'];

describe('S4 incident explainer (templates, no LLM)', () => {
  it('every alert type the watcher can raise, and every response, has a template', () => {
    for (const k of KINDS) for (const m of METHODS) expect(TEMPLATE_KEYS, `${k}/${m}`).toContain(`${k}/${m}`);
    for (const r of ['lockdown.started', 'lockdown.unlock_vote', 'lockdown.ended', 'decrypt.held', 'decrypt.released', 'group.same_source']) expect(TEMPLATE_KEYS, r).toContain(r);
  });

  it('a timeline has the four plain parts for every line, in time order, and the help path is always named safe', () => {
    const rng = mulberry32(5);
    const T0 = Date.UTC(2026, 10, 10);
    const flags = watch([...syntheticDay(rng, T0, { staff: 12 }), ...syntheticAttack('bulk_decrypt', rng, T0 + 15 * 3600_000, 'S-1234567890')], cfg, T0 + 864e5);
    const t = explain(flags, [{ at: T0 + 15.1 * 3600_000, type: 'lockdown.started', ref: null, count: 41 }]);
    expect(t.length).toBe(flags.length + 1);
    for (let i = 1; i < t.length; i++) expect(t[i].at).toBeGreaterThanOrEqual(t[i - 1].at);
    for (const line of t) {
      for (const part of ['what', 'touched', 'stillSafe', 'next']) expect(typeof line[part] === 'string' && line[part].length > 0, part).toBe(true);
      expect(line.stillSafe).toMatch(/help card|numbers/i);
    }
  });

  it('every kind × every method (the learned model too) renders four parts with no "no template" line', () => {
    for (const kind of KINDS) for (const method of [...METHODS, 'iforest']) {
      const [l] = explain([{ at: 1, key: 'S-0123456789', kind, method, value: 93, limit: 90 }], []);
      expect(l.what, `${kind}/${method}`).not.toMatch(/no plain-English template/);
      if (method === 'iforest') expect(l.what, 'a score is never shown as a count').not.toContain('93');
    }
  });

  it('free text in a reference never reaches a line (only S-…, system or a group name)', () => {
    const t = explain([{ at: 1, key: 'I feel like ending it', kind: 'decrypt', method: 'ceiling', value: 40, limit: 12 }], [{ at: 2, type: 'decrypt.held', ref: 'typed words', count: 0 }]);
    const text = JSON.stringify(t);
    expect(text).not.toContain('ending it');
    expect(text).not.toContain('typed words');
    expect(text).toContain('an unknown account');
  });

  it('a line never shows content: anything but a reference, a count, a kind or a time is dropped', () => {
    const t = explain([{ at: 1, key: 'S-abcdef0123', kind: 'decrypt', method: 'ceiling', value: 40, limit: 12, reason: 'I feel like ending it', body: 'secret post' } as any], [{ at: 2, type: 'decrypt.held', ref: 'S-abcdef0123', count: 21, note: 'typed words' } as any]);
    const text = JSON.stringify(t);
    for (const bad of ['ending it', 'secret post', 'typed words']) expect(text).not.toContain(bad);
    expect(text).toContain('S-abcdef0123');
  });

  it('an unknown alert type still gets an honest line, never silence', () => {
    const [line] = explain([{ at: 1, key: 'S-x', kind: 'something_new', method: 'ewma', value: 3, limit: 1 }], []);
    expect(line.what).toMatch(/no plain-English template/i);
  });
});
