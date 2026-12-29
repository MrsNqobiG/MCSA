// F54: the co-sign news for his Plans pages, asked for after the page opens (GET /api/cosign/news). His Plans are on his
// phone and must open with no signal, so no Plans page waits for the server before it shows.
type Share = { shareId: string; title: string; cosignedAt: string | null; tweak: string | null; brother: boolean; by: string | null; seen: boolean; declined: boolean; ref?: string; /** F402 */ did?: 'told' | 'confirmed' | null };
export type PlanNews = { waiting: boolean; signedIn: boolean; sharesFailed: boolean; grootman: string | null; /** F148: he is on a break */ grootmanAway?: boolean; brothers: string[]; shares: Share[]; /** F435: Plans his grootman was asked to check in on every week */ weekly?: Weekly[] };
type Weekly = { id: string; ref: string; days: number };

// checked by hand: a validation library here would be saved on every phone (23 kB)
const text = (v: unknown): v is string => typeof v === 'string';
const orNull = (v: unknown): v is string | null => v === null || text(v);
const yesNo = (v: unknown): v is boolean => typeof v === 'boolean';
function share(v: unknown): Share | null {
  const s = v as Record<string, unknown> | null;
  if (!s || typeof s !== 'object' || !text(s.shareId) || !text(s.title) || !orNull(s.cosignedAt) || !orNull(s.tweak) || !yesNo(s.brother) || !orNull(s.by) || !yesNo(s.seen) || !yesNo(s.declined)) return null;
  if (s.ref !== undefined && !text(s.ref)) return null;
  return { shareId: s.shareId, title: s.title, cosignedAt: s.cosignedAt, tweak: s.tweak, brother: s.brother, by: s.by, seen: s.seen, declined: s.declined, ...(text(s.ref) ? { ref: s.ref } : {}), ...(s.did === 'told' || s.did === 'confirmed' ? { did: s.did } : {}) };
}
function read(v: unknown): PlanNews | null {
  const a = v as Record<string, unknown> | null;
  if (!a || typeof a !== 'object' || !yesNo(a.signedIn) || !yesNo(a.sharesFailed) || !orNull(a.grootman) || !Array.isArray(a.brothers) || !a.brothers.every(text) || !Array.isArray(a.shares)) return null;
  const shares = a.shares.map(share), weekly = (Array.isArray(a.weekly) ? a.weekly : []).filter((w): w is Weekly => text(w?.id) && text(w.ref) && typeof w.days === 'number');
  if (shares.some((s) => !s)) return null;
  return { waiting: false, signedIn: a.signedIn, sharesFailed: a.sharesFailed, grootman: a.grootman, ...(a.grootmanAway === true ? { grootmanAway: true } : {}), brothers: a.brothers, shares: shares as Share[], ...(weekly.length ? { weekly } : {}) };
}

const NONE = { grootman: null, brothers: [], shares: [] };
/** before the answer: nothing is claimed either way, and the pages say they are checking */
export const WAITING: PlanNews = { waiting: true, signedIn: true, sharesFailed: false, ...NONE };
/** no answer (no signal, a busy server, an answer we can't read): whether he is signed in is not known, so nothing says "sign in" */
const FAILED: PlanNews = { waiting: false, signedIn: true, sharesFailed: true, ...NONE };

export async function planNews(f: typeof fetch = fetch): Promise<PlanNews> {
  try {
    const res = await f('/api/cosign/news', { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return FAILED;
    return read(await res.json()) ?? FAILED;
  } catch { return FAILED; }
}

/**
 * Asks now, and again when it may have changed under an open page: signal is back, or the browser brought the page back
 * as it was (Back after "Cancel request" would show the request still open). Returns the way to stop.
 */
export function watchNews(set: (n: PlanNews) => void, f: typeof fetch = fetch): () => void {
  let on = true;
  const ask = () => { void planNews(f).then((n) => { if (on) set(n); }); };
  const back = (e: PageTransitionEvent) => { if (e.persisted) ask(); };
  ask();
  addEventListener('online', ask);
  addEventListener('pageshow', back);
  return () => { on = false; removeEventListener('online', ask); removeEventListener('pageshow', back); };
}
