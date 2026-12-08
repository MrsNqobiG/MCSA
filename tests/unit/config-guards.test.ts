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
