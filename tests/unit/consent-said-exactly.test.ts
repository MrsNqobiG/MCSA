import { afterEach, describe, expect, it, vi } from 'vitest';
import copyOverrides from '../../config/copy-overrides.v0.json';
import copyDefaults from '../../src/lib/mockup/copy-defaults.json';
import firesides from '../../config/firesides.v0.json';
import grootman from '../../config/grootman.v0.json';
import askExpert from '../../config/ask-expert.v0.json';
import majitaMap from '../../config/majita-map.v0.json';

/**
 * L778 — Two consent modules, the gaps mutation testing found.
 * consent-wording: every consent keeps the exact words he was shown, and nothing is recorded if the screens change shape.
 * crisis-consent: whose "I'm not safe" request it is. A store that fails is "try again", never a yes and never a silent no.
 */
const LOGIC = '../../src/lib/mockup/logic.js', OVERRIDES = '../../config/copy-overrides.v0.json', IDENTITY = '../../src/lib/server/identity';
afterEach(() => { for (const m of [LOGIC, OVERRIDES, IDENTITY]) vi.doUnmock(m); vi.resetModules(); });
const wording = async () => { vi.resetModules(); return import('../../src/lib/server/consent-wording'); };

describe('the words of each consent', () => {
  it.each([['fireside_private', firesides], ['grootman_share', grootman], ['ask_expert', askExpert], ['majita_map', majitaMap]] as const)(
    '%s: the question and the button he pressed, on two lines', async (purpose, config) => {
      const w = (await wording()).wordings().get(purpose);
      expect(w).toMatchObject({ purpose, wording: `${config.consent.wording}\n${config.consent.yes}` });
      expect(config.consent.wording.length).toBeGreaterThan(10);
      expect(config.consent.yes.length).toBeGreaterThan(1);
    });

  it('every purpose has its words, under its own name, and they are worked out once', async () => {
    const m = await wording(), all = m.wordings();
    expect([...all.keys()].sort()).toEqual([...m.ALL_PURPOSES].sort());
    for (const [k, w] of all) { expect(w.purpose).toBe(k); expect(w.wording.trim()).not.toBe(''); }
    expect(m.wordings()).toBe(all);
  });

  const lead = (o: Record<string, { value: string }>, k: 'popiaLead' | 'popiaFooter') => o[k]?.value ?? (copyDefaults as Record<string, string>)[k];
  it('the notice he read ends with its lead and its footer, each on its own line', async () => {
    const o = copyOverrides.overrides as Record<string, { value: string }>;
    expect((await wording()).wordings().get('notice_read')!.wording.endsWith(`\n${lead(o, 'popiaLead')}\n${lead(o, 'popiaFooter')}`)).toBe(true);
  });
  it('a notice line with no changed copy is recorded as the design has it', async () => {
    const { popiaLead: _gone, ...overrides } = copyOverrides.overrides as Record<string, { value: string }>;
    vi.doMock(OVERRIDES, () => ({ default: { ...copyOverrides, overrides } }));
    expect((await wording()).wordings().get('notice_read')!.wording).toContain(`\n${(copyDefaults as Record<string, string>).popiaLead}\n`);
  });

  it.each(['popiaChecks', 'consents'])('one more line in %s: it stops, rather than record words under the wrong purpose', async (list) => {
    const { Component } = await vi.importActual<any>(LOGIC);
    for (const change of [(l: unknown[]) => [...l, l[0]], (l: unknown[]) => l.slice(1)]) {
      vi.doMock(LOGIC, () => ({ Component: class { v; constructor(p: unknown) { const v = new Component(p).renderVals(); this.v = { ...v, [list]: change(v[list]) }; } renderVals() { return this.v; } } }));
      const m = await wording();
      expect(() => m.wordings()).toThrow('mock-up consent screens changed shape');
    }
  });
});

describe('whose "I\'m not safe" request it is', () => {
  const HIM = 'a-man', REF = '7b0c1c1e-0000-4000-8000-000000000001';
  const load = async (hasConsent: () => Promise<boolean>, recordOnceConsent = vi.fn(async () => {})) => {
    vi.resetModules(); vi.doMock(IDENTITY, () => ({ hasConsent, recordOnceConsent }));
    return { ...(await import('../../src/lib/server/crisis-consent')), recordOnceConsent };
  };
  const down = async () => { throw new Error('down'); };

  it('the switch cannot be read: try again, and no Yes is recorded', async () => {
    const m = await load(down);
    expect(await m.ticketIdentity({ accountId: HIM, consented: true, askedNow: true, ref: REF })).toEqual({ ok: false, reason: 'store_unavailable' });
    expect(m.recordOnceConsent).not.toHaveBeenCalled();
  });
  it('his Yes cannot be recorded: try again, never his name without the record', async () => {
    const m = await load(async () => false, vi.fn(down));
    expect(await m.ticketIdentity({ accountId: HIM, consented: true, askedNow: true, ref: REF })).toEqual({ ok: false, reason: 'store_unavailable' });
  });
  it.each([[true, false], [false, true]])('signed out with one of the two set (consented %s, asked now %s): signed out', async (consented, askedNow) => {
    const m = await load(async () => true);
    expect(await m.ticketIdentity({ accountId: null, consented, askedNow, ref: REF })).toEqual({ ok: false, reason: 'signed_out' });
  });
  it('signed in, no consent and nothing asked: his request still goes, without his name', async () => {
    const m = await load(async () => false);
    expect(await m.ticketIdentity({ accountId: HIM, consented: false, askedNow: false })).toEqual({ ok: true, raisedBy: null });
    expect(m.recordOnceConsent).not.toHaveBeenCalled();
  });
});
