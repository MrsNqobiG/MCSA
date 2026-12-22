import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { ART_CACHE, KINDS, keptPictures, removePictures, sizeText } from '../../src/lib/saved-pictures';
import { isLow, readBattery } from '../../src/lib/battery';
import notif from '../../config/notifications.v0.json';

/** A one-cache CacheStorage stand-in: path → size in bytes. */
const store = (files: Record<string, number>, stuck = false) => {
  const kept = new Map(Object.entries(files).map(([p, n]) => ['http://x' + p, n]));
  const cache = {
    keys: async () => [...kept.keys()].map((url) => ({ url })),
    match: async (r: { url: string }) => new Response(new Uint8Array(kept.get(r.url) ?? 0)),
    delete: async (r: { url: string }) => (stuck ? false : kept.delete(r.url))
  };
  return { has: async (n: string) => n === ART_CACHE, open: async () => cache } as unknown as CacheStorage;
};

describe('G36: recovered Gemini pages, batch 3', () => {
  it('BM-06: reads the cache and folders the service worker really uses', () => {
    const sw = fs.readFileSync('src/service-worker.ts', 'utf8');
    expect(sw).toContain(`const ART = '${ART_CACHE}'`);
    for (const k of KINDS) expect(sw).toContain(`url.pathname.startsWith('${k.prefix}')`);
  });

  it('BM-06: counts and sizes are measured; one kind goes without the other; a failed removal is not "removed"', async () => {
    const s = store({ '/avatars/a1.png': 1000, '/avatars/a2.png': 500, '/look/p.webp': 2_000_000 });
    expect(await keptPictures(s)).toEqual([{ id: 'faces', label: 'Avatar pictures', count: 2, bytes: 1500 }, { id: 'photos', label: 'Photographs', count: 1, bytes: 2_000_000 }]);
    expect(await removePictures('faces', s)).toBe(true);
    expect((await keptPictures(s))!.map((k) => k.count)).toEqual([0, 1]);
    expect(await removePictures('faces', store({ '/avatars/a1.png': 1 }, true))).toBe(false);
    expect(await keptPictures({ has: async () => { throw new Error('blocked'); } } as unknown as CacheStorage)).toBeNull();
    expect([0, 400, 1500, 2_340_000].map(sizeText)).toEqual(['0 KB', '1 KB', '2 KB', '2.3 MB']);
  });

  it('ST-03: a browser that hides the battery gives null, never a made-up level; charging is never "low"', async () => {
    expect(await readBattery({})).toBeNull();
    expect(await readBattery({ getBattery: async () => { throw new Error('no'); } })).toBeNull();
    const b = await readBattery({ getBattery: async () => ({ level: 0.18, charging: false }) });
    expect(b).toEqual({ percent: 18, charging: false });
    expect(isLow(b!)).toBe(true);
    expect(isLow({ percent: 18, charging: true })).toBe(false);
    expect(isLow({ percent: 21, charging: false })).toBe(false);
  });

  it('ST-22: reads the same saved sound switch as the sound module', () => {
    const key = fs.readFileSync('src/lib/look/sound.svelte.js', 'utf8').match(/KEY = '([^']+)'/)![1];
    expect(fs.readFileSync('src/routes/settings/shared-phone/+page.svelte', 'utf8')).toContain(`localStorage.getItem('${key}')`);
  });

  it('MS-27: the page shows the server\'s own lock-screen line, not a copy of it', () => {
    const page = fs.readFileSync('src/routes/messages/lock-preview/+page.svelte', 'utf8');
    expect(page).toContain('{cfg.lockScreenLine}');
    expect(page).not.toContain(notif.lockScreenLine);
  });
});
