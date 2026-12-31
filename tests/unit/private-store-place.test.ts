import { afterEach, expect, it, vi } from 'vitest';
/** L795 — a page keeps to the man it opened its stores for. The browser is stood in for here: which store it asks to open is what counts. */
const A = 'a'.repeat(16);
async function page(pathname: string, whose: object, cookie = '') {
  vi.resetModules(); const kept = new Map<string, string>([['mcsa.whose.v1', JSON.stringify(whose)], ['mcsa.journal.mark.v1', 'm1']]), asked: string[] = [], hear: Record<string, ((e: unknown) => void)[]> = {}, went: string[] = [];
  const doc = { getElementById: () => null,  cookie, body: { style: { visibility: '' } } };
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
  vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
  vi.stubGlobal('document', doc); vi.stubGlobal('location', { pathname, search: '', replace: (to: string) => went.push(to === '/' ? 'left' : to === pathname ? 'again' : to), reload: () => went.push('reloaded') }); // F320: again, never by reload()
  vi.stubGlobal('window', globalThis); vi.stubGlobal('addEventListener', (k: string, f: (e: unknown) => void) => (hear[k] ??= []).push(f)); vi.stubGlobal('dispatchEvent', () => true);
  vi.stubGlobal('indexedDB', { open: (n: string) => { asked.push(n); throw new Error('not here'); } });
  const { privateStore } = await import('../../src/lib/private-store.js'), { slotName } = await import('../../src/lib/private-wipe.js'), store = privateStore('mcsa-goals');
  const look = async () => { await store.list().catch(() => {}); return asked.at(-1); };
  const says = (w: object) => { kept.set('mcsa.whose.v1', JSON.stringify(w)); for (const f of hear.storage ?? []) f({ key: 'mcsa.whose.v1', newValue: JSON.stringify(w) }); };
  return { look, says, doc, went, place: (n: number) => slotName('mcsa-goals', n) };
}
afterEach(() => vi.unstubAllGlobals());

for (const first of [true, false]) it(`a signed-out home had nobody's store open; a man with a place of his own signs in: it goes on in his place${first ? ', also before his sign-in tag is taken off' : ''}`, async () => {
  const p = await page('/', { now: 1, men: [A, ''], used: [1, 1] }); expect(await p.look()).toBe(p.place(1));
  if (first) p.doc.cookie = `mcsa_named=${A}`; p.says({ now: 0, men: [A, ''], used: [2, 1] }); p.doc.cookie = '';
  expect(await p.look()).toBe(p.place(0)); expect(p.went).toEqual([]);
});
it('any other page starts again as his', async () => {
  const p = await page('/goals', { now: 1, men: [A, ''], used: [1, 1] }); await p.look(); p.doc.cookie = `mcsa_named=${A}`; p.says({ now: 0, men: [A, ''], used: [2, 1] }); expect(p.went).toEqual(['again']);
});
it('a first sign-in that keeps the same place moves nobody', async () => {
  const p = await page('/goals', { now: 0, men: [], used: [] }); const was = await p.look(); p.doc.cookie = `mcsa_named=${A}`; p.says({ now: 0, men: [A], used: [2] }); expect(p.went).toEqual([]); expect(await p.look()).toBe(was);
});
it('he is named by the cookie before this phone has written it down: his place is not known yet, so nobody is moved', async () => {
  const p = await page('/goals', { now: 0, men: [], used: [] }); await p.look(); p.doc.cookie = `mcsa_named=${A}`; p.says({ now: 0, men: [], used: [] }); expect(p.went).toEqual([]);
});

/** F299, third part — his hash is worked out once on a page; who is here now is read from the phone at every look. */
it('one hash per man, shared while it is still being worked out; one that failed is tried again', async () => {
  await page('/', { now: 0, men: [], used: [] }); const { tagOf } = await import('../../src/lib/private-wipe.js'), digest = vi.spyOn(crypto.subtle, 'digest');
  try {
    digest.mockRejectedValueOnce(new Error('not now')); await expect(tagOf('made_up')).rejects.toThrow('not now');
    const [a, b] = await Promise.all([tagOf('made_up'), tagOf('Made_Up')]), other = await tagOf('made_up_2');
    expect(a).toMatch(/^[0-9a-f]{16}$/); expect(b).toBe(a); expect(other).not.toBe(a); expect(await tagOf('made_up')).toBe(a); expect(digest).toHaveBeenCalledTimes(3);
  } finally { digest.mockRestore(); }
});
it('a hash the page already has does not keep a man here: another man comes in, by the phone\'s list or by his cookie, and the next look says so', async () => {
  const { tagOf } = await import('../../src/lib/private-wipe.js'), a = await tagOf('made_up'), b = await tagOf('made_up_2');
  const p = await page('/', { now: 0, men: [a], used: [1] }), { notHim } = await import('../../src/lib/private-store.js');
  expect([await notHim('made_up'), await notHim('made_up_2')]).toEqual([false, true]);
  p.says({ now: 1, men: [a, b], used: [1, 2] }); expect([await notHim('made_up'), await notHim('made_up_2')]).toEqual([true, false]);
  p.doc.cookie = `mcsa_named=${a}`; expect([await notHim('made_up'), await notHim('made_up_2')]).toEqual([false, true]);
});
it('he came in while the hash was still being worked out: the look that waited for it says so too', async () => {
  const { tagOf: real } = await import('../../src/lib/private-wipe.js'), a = await real('made_up'), b = await real('made_up_2');
  const p = await page('/', { now: 0, men: [a], used: [1] }), { notHim } = await import('../../src/lib/private-store.js');
  const was = crypto.subtle.digest.bind(crypto.subtle); let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  const digest = vi.spyOn(crypto.subtle, 'digest').mockImplementation(async (...x) => { await held; return was(...x); });
  try { const look = notHim('made_up'); p.says({ now: 1, men: [a, b], used: [1, 2] }); go(); expect(await look).toBe(true); } finally { digest.mockRestore(); }
});
