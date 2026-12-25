// BM-06 (G36): the pictures the service worker has really kept on this phone (src/service-worker.ts, ART): avatar faces and
// the Best experience photographs. Sizes are measured from the kept files, never estimated. Nothing else is a download today.
export const ART_CACHE = 'mcsa-art-v1';
export const KINDS = [
  { id: 'faces', prefix: '/avatars/', label: 'Avatar pictures' },
  { id: 'photos', prefix: '/look/', label: 'Photographs' }
] as const;
export type Kind = (typeof KINDS)[number]['id'];
export type Kept = { id: Kind; label: string; count: number; bytes: number };
type Store = Pick<CacheStorage, 'has' | 'open'>;

const ofKind = async (cache: Cache, prefix: string) => (await cache.keys()).filter((r) => new URL(r.url).pathname.startsWith(prefix));

/** null when this browser won't say (no cache storage, or it refuses). */
export async function keptPictures(store: Store | undefined = globalThis.caches): Promise<Kept[] | null> {
  if (!store) return null;
  try {
    const cache = (await store.has(ART_CACHE)) ? await store.open(ART_CACHE) : null;
    const out: Kept[] = [];
    for (const k of KINDS) {
      const reqs = cache ? await ofKind(cache, k.prefix) : [];
      let bytes = 0;
      for (const r of reqs) bytes += (await (await cache!.match(r))?.blob())?.size ?? 0;
      out.push({ id: k.id, label: k.label, count: reqs.length, bytes });
    }
    return out;
  } catch {
    return null;
  }
}

/** True only when none of that kind is left. */
export async function removePictures(id: Kind, store: Store | undefined = globalThis.caches): Promise<boolean> {
  const kind = KINDS.find((k) => k.id === id);
  if (!store || !kind) return false;
  try {
    const cache = await store.open(ART_CACHE);
    for (const r of await ofKind(cache, kind.prefix)) await cache.delete(r);
    return (await ofKind(cache, kind.prefix)).length === 0;
  } catch {
    return false;
  }
}

export const sizeText = (bytes: number) => (bytes <= 0 ? '0 KB' : bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
