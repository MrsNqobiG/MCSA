import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { HELP_CACHE, PARTS, SHELL_PREFIX, readOffline } from '../../src/lib/offline-ready';
import { loadRoomSwitches, loadThreadInfo, saveRoomSwitch } from '../../src/lib/recovered-client';

const answer = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
const offline = (async () => { throw new Error('offline'); }) as unknown as typeof fetch;
/** A CacheStorage stand-in: cache name → kept paths. */
const store = (kept: Record<string, string[]>) => ({
  keys: async () => Object.keys(kept),
  match: async (path: string, o?: { cacheName?: string }) => (kept[o?.cacheName ?? '']?.includes(path) ? new Response('x') : undefined)
}) as unknown as CacheStorage;
const SHELL = SHELL_PREFIX + 'v1';
const pages = PARTS.map((p) => p.path as string).filter((p) => p !== '/help');

describe('G34: recovered Gemini pages, batch 2', () => {
  it('ON-03: the page reads the same caches and pages the service worker fills', () => {
    const sw = fs.readFileSync('src/service-worker.ts', 'utf8');
    expect(sw).toContain('const SHELL = `' + SHELL_PREFIX + '${version}`');
    expect(sw).toContain(`const HELP = '${HELP_CACHE}'`);
    const kept = JSON.parse(sw.match(/const PRECACHED_PAGES = (\[[^\]]*\]);/)![1].replace(/'/g, '"')) as string[];
    expect([...pages].sort()).toEqual(['/', ...kept].sort());
  });

  it('ON-03: ready only when every part is kept and the worker is running', async () => {
    const all = store({ [HELP_CACHE]: ['/help'], [SHELL]: pages });
    expect((await readOffline(all, 'active', false)).state, 'F239: pages without the files they run on').toBe('partly');
    expect((await readOffline(all, 'active')).state).toBe('ready');
    expect((await readOffline(all, 'pending')).state).toBe('saving');
    expect((await readOffline(all, 'none')).state).toBe('none');
    const some = await readOffline(store({ [HELP_CACHE]: ['/help'], [SHELL]: ['/'] }), 'active');
    expect(some.state).toBe('partly');
    expect(some.parts.filter((p) => p.saved).map((p) => p.path)).toEqual(['/help', '/', 'files']);
    expect((await readOffline(store({ [SHELL]: ['/help', ...pages] }), 'active')).state).toBe('none'); // help must be in its own cache
    expect((await readOffline(store({}), 'active')).state).toBe('none');
  });

  it('MS-05: a failure or a stranger\'s thread is never shown as a conversation', async () => {
    expect(await loadThreadInfo(answer(200, { ok: true, handle: 'x', met: 'fireside', blockedByMe: false }), 'i')).toEqual({ state: 'ok', handle: 'x', met: 'fireside', blockedByMe: false });
    expect(await loadThreadInfo(answer(401, {}), 'i')).toEqual({ state: 'signed_out' });
    expect(await loadThreadInfo(answer(404, {}), 'i')).toEqual({ state: 'not_found' });
    expect(await loadThreadInfo(answer(200, { ok: true }), 'i')).toEqual({ state: 'error' });
    expect(await loadThreadInfo(offline, 'i')).toEqual({ state: 'error' });
  });

  it('N32: a switch is saved only when the server sends the saved value back', async () => {
    expect(await saveRoomSwitch(answer(200, { ok: true, prefs: { notify: false } }), 'father', 'notify', false)).toBe(false);
    expect(await saveRoomSwitch(answer(200, { ok: true }), 'father', 'notify', false)).toBeNull();
    expect(await saveRoomSwitch(answer(429, { ok: false }), 'father', 'notify', false)).toBeNull();
    expect(await saveRoomSwitch(offline, 'father', 'notify', false)).toBeNull();
    expect(await loadRoomSwitches(answer(200, { ok: true }))).toEqual({ state: 'error' });
  });
});
