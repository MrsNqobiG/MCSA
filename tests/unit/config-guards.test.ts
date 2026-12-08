import { describe, it, expect, vi, afterEach } from 'vitest';
import retention from '../../config/retention.v0.json';
import triageCfg from '../../config/triage.v0.json';

/**
 * L402 (pre-gate mutation score): two configuration guards, proven against broken configs.
 *  · the purge refuses to start without the list of help-request sources it keeps at deletion (operator 6 Dec);
 *  · an expert close outcome with no words is never offered as a button.
 */
afterEach(() => { vi.doUnmock('../../config/retention.v0.json'); vi.doUnmock('../../config/triage.v0.json'); vi.resetModules(); });

describe('the deletion purge refuses to start without its kept sources (L402)', () => {
  for (const bad of [undefined, [], 'help', [1], ['help', 2]]) {
    it(`inFlightHelpSources = ${JSON.stringify(bad)}: refuses`, async () => {
      vi.resetModules();
      vi.doMock('../../config/retention.v0.json', () => ({ default: { ...retention, inFlightHelpSources: bad } }));
      await expect(import('../../src/lib/server/rights')).rejects.toThrow(/REFUSING TO START: config\/retention\.v0\.json inFlightHelpSources/);
    });
  }
  for (const bad of ['delete_all', undefined, 'keep']) {
    it(`inFlightHelp = ${JSON.stringify(bad)}: refuses (L402 gate 7: only the operator's behaviour)`, async () => {
      vi.resetModules();
      vi.doMock('../../config/retention.v0.json', () => ({ default: { ...retention, inFlightHelp: bad } }));
      await expect(import('../../src/lib/server/rights')).rejects.toThrow(/REFUSING TO START: config\/retention\.v0\.json inFlightHelp must be "keep_unlinked"/);
    });
  }
  for (const bad of [undefined, -1, 0, 1.5, '60']) {
    it(`adminCloseMinWaitMinutes = ${JSON.stringify(bad)}: refuses (L402 gate 7; 0 since gate 8)`, async () => {
      vi.resetModules();
      vi.doMock('../../config/triage.v0.json', () => ({ default: { ...triageCfg, adminCloseMinWaitMinutes: bad } }));
      await expect(import('../../src/lib/server/triage')).rejects.toThrow(/REFUSING TO START: config\/triage\.v0\.json adminCloseMinWaitMinutes/);
    });
  }
  it('a proper list loads', async () => {
    vi.resetModules();
    vi.doMock('../../config/retention.v0.json', () => ({ default: { ...retention, inFlightHelpSources: ['help'] } }));
    await expect(import('../../src/lib/server/rights')).resolves.toBeTruthy();
  });
});

describe('a close outcome with no words is never offered (L402)', () => {
  it('only outcomes with a label become buttons, each with its own label', async () => {
    vi.resetModules();
    vi.doMock('../../config/triage.v0.json', () => ({ default: { ...triageCfg, closeOutcomes: ['supported', 'referred_on', 'no_words'], closeOutcomeLabels: { supported: 'supported', referred_on: 'referred on' } } }));
    const t = await import('../../src/lib/server/triage');
    expect(t.CLOSE_OUTCOME_CHOICES).toEqual([{ value: 'supported', label: 'supported' }, { value: 'referred_on', label: 'referred on' }]);
  });
  it('no labels at all in config: no close button is offered (never an unnamed one)', async () => {
    vi.resetModules();
    const { closeOutcomeLabels: _drop, ...rest } = triageCfg as unknown as Record<string, unknown>;
    vi.doMock('../../config/triage.v0.json', () => ({ default: rest }));
    const t = await import('../../src/lib/server/triage');
    expect(t.CLOSE_OUTCOME_CHOICES).toEqual([]);
  });
});

describe('L402 gate 8 (#6/#9/#12/#20/#28/#41/#49): the written record says what the code does', () => {
  const fs = () => import('node:fs');
  it('retention notes never describe an inFlightHelp value rights.ts refuses, nor a kept ticket that "cannot be closed"', () => {
    const notes = JSON.stringify(retention);
    expect(notes).not.toContain('other than \\"delete_all\\"');
    expect(notes).not.toMatch(/cannot be closed truthfully/);
    expect(retention.inFlightHelpSourcesNote).toContain('must be \"keep_unlinked\"');
  });
  it('no safety text claims a "Delete anyway" control (the operator removed it, 30 Nov)', async () => {
    const { readFileSync } = await fs();
    for (const f of ['docs/safety/stpa-crisis-path.md', 'src/lib/help-request.js', 'docs/gate0/05-device-storage-policy.md']) {
      const text = readFileSync(f, 'utf8');
      expect(text, f).not.toMatch(/"Delete anyway"\s*(only|\/)/);
      expect(text, f).not.toMatch(/Delete anyway" \/|\/ "Delete anyway"/);
    }
    expect(readFileSync('docs/gate0/05-device-storage-policy.md', 'utf8')).not.toContain('an operator question');
    expect(readFileSync('src/routes/api/crisis/tickets/+server.ts', 'utf8')).not.toContain('open operator question');
  });
  it('the submission report never says a racing cancellation wins (a marked purge always finishes)', async () => {
    const { readFileSync } = await fs();
    expect(readFileSync('docs/submission/HONESTY_REPORT.md', 'utf8')).not.toContain('a cancellation that races the purge wins');
  });
});

describe('L402 gate 8 (#5): the Privacy delete row can never fall back to "Gone in 30 days"', () => {
  it('the override exists and is honest; the screen has no literal fallback', async () => {
    const { readFileSync } = await import('node:fs');
    const o = JSON.parse(readFileSync('config/copy-overrides.v0.json', 'utf8'));
    expect(typeof o.overrides.privacyDeleteSub?.value).toBe('string');
    expect(o.overrides.privacyDeleteSub.value).not.toMatch(/^Gone in 30 days/);
    expect(readFileSync('src/lib/screens/PrivacyScreen.svelte', 'utf8')).not.toContain('Gone in 30 days');
  });
});
