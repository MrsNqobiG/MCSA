// ON-03 (G34): what is REALLY saved on this phone, read from the caches the service worker fills (src/service-worker.ts).
// Nothing here is assumed: a part counts as saved only when its page is in the cache.
export const HELP_CACHE = 'mcsa-help-v1';
export const SHELL_PREFIX = 'mcsa-shell-';
export const PARTS = [
  { path: '/help', label: 'Help numbers' },
  { path: '/', label: 'The app' },
  { path: '/tools', label: 'Tools' },
  { path: '/journal', label: 'Your journal page' },
  { path: '/goals', label: 'Your goals page' },
  { path: '/better-man', label: 'Better Man' },
  { path: '/better-man/lookback', label: 'The weekly look-back' },
  { path: '/better-man/challenges', label: 'The solo challenges list' },
  { path: '/better-man/tools', label: 'The tools list' },
  { path: '/messages', label: 'Your inbox page' },
  { path: '/safety/block', label: 'Blocking a man' },
  { path: '/safety/mute', label: 'Muting a man' },
  { path: '/settings/blocked', label: 'Your blocked list page' },
  { path: '/settings/blocked/unblock', label: 'Unblocking a man' },
  { path: '/posts/report', label: 'Reporting a post' },
  { path: '/settings/contact', label: 'Writing to the team' },
  { path: '/settings/waiting', label: 'What is not sent yet' },
  { path: '/settings/phone-mode', label: 'Phone mode' },
  { path: '/settings/phone-mode/mix', label: 'Fine-tuning your mode' },
  { path: '/settings/low-battery', label: 'Battery saver' },
  { path: '/majita/week/check-ins', label: 'Your week in check-ins' },
  { path: '/settings/download-data', label: 'Download my data' },
  { path: '/help/write', label: 'Write instead of calling' },
  { path: '/access', label: 'Accessibility settings' },
  { path: '/welcome/story', label: 'The short story' },
  { path: '/welcome/about', label: 'What MCSA is' },
  { path: '/welcome/someone-else', label: 'Here for someone else' },
  { path: '/welcome/under-18', label: 'If you are under 18' }
] as const;

type Part = { path: string; label: string; saved: boolean };
export type Ready = { state: 'ready' | 'partly' | 'saving' | 'none' | 'unsupported'; parts: Part[] };

/** Worker: 'active' answers with no signal; 'pending' is still installing; 'none' means the kept copies would not be used. */
export type Worker = 'active' | 'pending' | 'none';

export async function readOffline(store: Pick<CacheStorage, 'keys' | 'match'>, worker: Worker, whole = true): Promise<Ready> {
  const shells = (await store.keys()).filter((k) => k.startsWith(SHELL_PREFIX));
  const parts: Part[] = [];
  for (const p of PARTS) {
    let saved = false;
    for (const cacheName of p.path === '/help' ? [HELP_CACHE] : shells) saved ||= Boolean(await store.match(p.path, { cacheName }));
    parts.push({ ...p, saved });
  }
  parts.push({ path: 'files', label: 'The files the app runs on', saved: whole });
  if (worker === 'pending') return { state: 'saving', parts };
  if (worker === 'none' || !parts[0].saved) return { state: 'none', parts };
  return { state: parts.every((p) => p.saved) ? 'ready' : 'partly', parts };
}

/** F239: are all the app's own files here? Only the worker knows the list. It says 'here' at once and
 *  answers when it has looked; one that says 'here' and does not finish is not known, so not whole. One from before F239 says nothing,
 *  and it only ever took over with all of them. */
const askWhole = (w: ServiceWorker) => new Promise<boolean>((ok) => {
  const { port1, port2 } = new MessageChannel();
  const old = setTimeout(ok, 2000, true);
  port1.onmessage = (e) => {
    clearTimeout(old);
    if (e.data === 'here') setTimeout(ok, 5000, false); else ok(e.data === true);
  };
  w.postMessage('whole?', [port2]);
});

/** Reads this phone. A browser that keeps nothing (or refuses) is 'unsupported', never 'ready'. */
export async function checkThisPhone(): Promise<Ready> {
  try {
    if (!('serviceWorker' in navigator) || !('caches' in globalThis)) return { state: 'unsupported', parts: [] };
    const reg = await navigator.serviceWorker.getRegistration();
    return await readOffline(caches, reg?.active ? 'active' : reg?.installing || reg?.waiting ? 'pending' : 'none', reg?.active ? await askWhole(reg.active) : false);
  } catch {
    return { state: 'unsupported', parts: [] };
  }
}
