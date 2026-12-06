/**
 * L909q (crisis path): deadlines for the worker that keeps the crisis card. Its own module so the timing can be unit-tested
 * with a fake fetch (a stalled BODY cannot be produced in Playwright). Written for the operator's floor (30 Nov: "ES2017:
 * Chrome 55+"): no Promise.allSettled, AbortController only behind typeof — the timer race holds either way.
 */

/** run `work` under one deadline that covers ALL of it (headers, body, storing), aborting where AbortController exists */
export function deadline<T>(work: (signal?: AbortSignal) => Promise<T>, ms: number): Promise<T> {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => { if (ctrl) ctrl.abort(); reject(new Error('timeout')); }, ms);
  });
  return Promise.race([work(ctrl ? ctrl.signal : undefined), timeout]).then(
    (v) => { clearTimeout(timer); return v; },
    (e) => { clearTimeout(timer); throw e; }
  );
}

/** fetch whose deadline covers the response headers (the caller reads the body itself) */
export function timedFetch(req: RequestInfo, ms: number, f: typeof fetch = fetch): Promise<Response> {
  return deadline((signal) => f(req, signal ? { signal } : undefined), ms);
}

/**
 * fetch a file and store it, all under one deadline: headers, the BODY and the cache write (L909m's timer stopped at the
 * headers, so a stalled body still held the install open). Only an ok, same-origin answer is kept.
 */
export function keepWithin(cache: Pick<Cache, 'put'>, url: string, ms: number, f: typeof fetch = fetch, isOk: (res: Response) => Promise<boolean> = async () => true): Promise<void> {
  return deadline(async (signal) => {
    const res = await f(url, signal ? { signal } : undefined);
    if (!res.ok || res.type !== 'basic') throw new Error('not kept: ' + res.status);
    if (!(await isOk(res))) throw new Error('not kept: not the expected content'); // L909ae: the card must be the card
    const body = await res.blob();
    await cache.put(url, new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers }));
  }, ms);
}

/** every promise settled, failures ignored (Promise.allSettled without the ES2020 API) */
export const settle = (ps: Promise<unknown>[]) => Promise.all(ps.map((p) => p.then(() => undefined, () => undefined)));

/**
 * L909r: run `fn` over `items` at most `n` at a time, every failure ignored. Each item's own deadline (inside `fn`) then
 * starts when its request STARTS, not while it waits behind the browser's per-host connection limit on a slow link
 * (re-gate 3: all ~130 started at once, and queued requests timed out and threw away bytes already paid for).
 */
export async function pool<T>(items: T[], n: number, fn: (item: T) => Promise<unknown>, budgetMs = Infinity, now: () => number = Date.now): Promise<void> {
  // L909t: an overall budget — no new item STARTS once it is spent (an item already started still ends within its own
  // deadline). Without it a crawling link made the install (files / n) x 20 s long, past Chrome's 5-minute event limit.
  const start = now();
  let next = 0;
  const worker = async () => {
    while (next < items.length && now() - start < budgetMs) {
      const item = items[next++];
      await fn(item).then(() => undefined, () => undefined);
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
}

/**
 * L909u: fetch a response and read its WHOLE body under one deadline, returning a fresh Response built from it. For the
 * /help route: a response whose headers arrive but whose body stalls must still fall back to the numbers in time.
 */
export function fetchWhole(req: RequestInfo, ms: number, f: typeof fetch = fetch): Promise<Response> {
  return deadline(async (signal) => {
    const res = await f(req, signal ? { signal } : undefined);
    const body = await res.blob();
    return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
  }, ms);
}

/**
 * L909w: before an UPDATE fetches anything, copy the content-hashed files it shares with the previous version's shell
 * (same name = same bytes for /_app/immutable/), and return the paths still missing. A slow link that runs out of the
 * install budget then still has every unchanged chunk, instead of losing the old complete shell at activate. Only the
 * `immutable` list is carried: other static files keep their name when their content changes.
 */
export async function carryOver(
  immutablePaths: string[],
  into: Pick<Cache, 'put'>,
  oldCaches: Pick<Cache, 'match'>[]
): Promise<string[]> {
  const missing: string[] = [];
  for (const p of immutablePaths) {
    // L909aa: best effort per file — a storage error (a full phone: QuotaExceededError) or a vanished cache must never fail
    // the install; that file is simply fetched like any missing one
    try {
      let hit: Response | undefined;
      for (const c of oldCaches) { hit = await c.match(p); if (hit) break; }
      if (hit) await into.put(p, hit); else missing.push(p);
    } catch {
      missing.push(p);
    }
  }
  return missing;
}

/**
 * L909aa: what the install fetches after the carry-over: every non-hashed file (static files change content under the
 * same name, so they are always fetched) and every hashed file the carry-over did not copy. Pure, so it is unit-tested.
 */
export function planShellFetch(shellAssets: string[], immutablePaths: string[], stillMissing: Set<string>): string[] {
  const hashed = new Set(immutablePaths);
  return shellAssets.filter((a) => !hashed.has(a) || stillMissing.has(a));
}

/**
 * L909ab/L909ad: fetch the /help card and store it. Two promises, so the ANSWER never waits on storage:
 *  - `answer`: the fresh response as soon as the network gave it (undefined on a network failure, reported once);
 *  - `stored`: settles when the copy is stored, under its own deadline (`storeMs`), or at once when there is nothing to
 *    store. Neither ever rejects. The kept-card path holds `stored` (waitUntil); the no-card path answers with `answer`.
 */
export function refreshCard(
  get: () => Promise<Response>,
  store: (res: Response) => Promise<void>,
  onNetFail: () => void,
  storeMs = 20_000,
  isCard: (res: Response) => Promise<boolean> = async (res) => res.ok
): { answer: Promise<Response | undefined>; stored: Promise<void> } {
  // L909ae: only a response that IS the card is answered with or stored; anything else is treated as no answer
  // L909af: a 200 that is not the card is reported too (the people running this must hear that the route is wrong)
  const answer = get().then(async (r) => { if (await isCard(r)) return r; onNetFail(); return undefined; }, () => { onNetFail(); return undefined; });
  const stored = answer.then((res) => (res ? deadline(() => store(res.clone()), storeMs) : undefined)).then(() => undefined, () => undefined);
  return { answer, stored };
}

/**
 * L909ab: extend an event with `p` where the engine allows it. Older engines inside the operator's floor (e.g. Firefox
 * 52, before async waitUntil) THROW when it is called after an await; on the /help path that throw must never reach the
 * answer, so it is caught and the work simply runs unheld.
 */
export function holdIfPossible(event: { waitUntil(p: Promise<unknown>): void }, p: Promise<unknown>): void {
  try { event.waitUntil(p); } catch { /* engine without async waitUntil: p still runs */ }
}

/**
 * L909ae: is this response really the crisis card? HTML, and every tel: link of the generated crisis lines in it. A 200
 * from a host, CDN or edge (a maintenance page, an app fallback) must never replace the kept card or be shown as it.
 * Reads a CLONE; never throws (a body that cannot be read is not the card).
 */
export async function isHelpCard(res: Response, telHrefs: string[]): Promise<boolean> {
  try {
    if (!res.ok || !(res.headers.get('content-type') ?? '').startsWith('text/html')) return false;
    const text = await res.clone().text();
    return telHrefs.length > 0 && telHrefs.every((h) => text.includes(`href="${h}"`));
  } catch {
    return false;
  }
}

/** L909ae: a cache read that can never throw into an answer (a storage error is treated as a miss) */
export function safeMatch(match: () => Promise<Response | undefined>): Promise<Response | undefined> {
  try { return match().then((r) => r, () => undefined); } catch { return Promise.resolve(undefined); }
}

/**
 * L909af: fetch that skips the browser's HTTP cache (`cache: 'no-cache'` revalidates). /help is served with a 24 h max-age,
 * so after a deploy that changes a crisis line the worker could otherwise get YESTERDAY's card, which the card check
 * (this build's lines) then refuses. Engines older than request cache modes ignore the option (recorded limit).
 */
export const freshFetch: typeof fetch = (input, init) => fetch(input, Object.assign({}, init, { cache: 'no-cache' as RequestCache }));
