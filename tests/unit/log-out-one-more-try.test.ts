import { describe, it, expect, vi, beforeEach } from 'vitest';

/** F270: what the one more try may say (log-out.ts). It never says "sent" on anything but MCSA's yes, and it always ends. */
let kept: () => Promise<Record<string, number>> = async () => ({});
vi.mock('../../src/lib/offline-queue.js', () => ({ keptByPath: () => kept() }));
vi.mock('../../src/lib/LogOutPanel.svelte', () => ({ default: {} }));
const T = '/api/crisis/tickets';
const { oneMoreTry } = await import('../../src/lib/log-out');
describe('one more try before a log-out', () => {
  beforeEach(() => { kept = async () => ({}); });
  const run = (live: () => string, again = async () => {}, no = false, ms = 600) => oneMoreTry(live, again, () => no, ms);
  it('nothing waiting: none, and nothing is sent', async () => { const again = vi.fn(async () => {}); expect(await run(() => 'sent', again)).toBe('none'); expect(again).not.toHaveBeenCalled(); });
  it('the page has one: sent, alone, or no, as MCSA answered', async () => {
    for (const [end, want] of [['sent', 'sent'], ['sentNoName', 'alone'], ['sentNoReply', 'alone'], ['', 'no'], ['signedOut', 'no']]) { let st = 'queued'; expect(await run(() => st, async () => { st = end; })).toBe(want); }
  });
  it('one that this phone could not keep counts too', async () => { let st = 'notSaved'; expect(await run(() => st, async () => { st = 'sent'; })).toBe('sent'); });
  it('the page is done but an older one still waits: waits', async () => { let st = 'queued'; kept = async () => ({ [T]: 1 }); expect(await run(() => st, async () => { st = 'sent'; })).toBe('waits'); });
  it('only a kept one: sent when it is gone, no when MCSA refused it', async () => {
    for (const no of [false, true]) { let n = 1; kept = async () => ({ [T]: n }); expect(await run(() => '', async () => { n = 0; }, no)).toBe(no ? 'no' : 'sent'); }
  });
  it('the kept copy is refused while the live one goes without his name: alone, never "nobody has seen it"', async () => { let st = 'queued'; expect(await run(() => st, async () => { st = 'sentNoName'; }, true)).toBe('alone'); });
  it('never answered: it ends', async () => { kept = async () => ({ [T]: 1 }); expect(await run(() => '', () => new Promise(() => {}))).toBe('waits'); });
  it('the phone cannot say: ask, never none', async () => {
    kept = async () => { throw new Error('no'); }; expect(await run(() => '')).toBe('ask');
    kept = async () => ({ '?': 1 }); expect(await run(() => '')).toBe('ask');
  });
  it('pressed while the phone was looking: it is tried', async () => { let st = ''; kept = async () => { st = 'queued'; return {}; }; expect(await run(() => st, async () => { st = 'sent'; kept = async () => ({}); })).toBe('sent'); });
});
