/**
 * BM-42 (F145) — words shared into his journal from another app's share sheet. The service worker takes them on the phone
 * (static/manifest.webmanifest share_target), holds them in memory only, and hands them once to the journal page. They are
 * never in an address, never written down by the worker, and never sent to MCSA.
 */
export const SHARE_IN_URL = '/journal/shared';
export const TAKE = 'mcsa-take-shared-words';
export const SHARE_IN_MAX = 20_000;
export const SHARE_IN_MS = 5 * 60_000;

/** One plain text from what the other app gave: a title, a text, a link. Nothing twice. @param {(string | null | undefined)[]} parts */
export function sharedWords(parts) {
  /** @type {string[]} */
  const out = [];
  for (const p of parts) {
    const s = typeof p === 'string' ? p.replace(/\r\n?/g, '\n').trim() : '';
    if (s && !out.some((o) => o.includes(s))) out.push(s);
  }
  const whole = out.join('\n');
  return whole.length > SHARE_IN_MAX ? `${[...whole.slice(0, SHARE_IN_MAX)].slice(0, -1).join('')}…` : whole;
}

/** Held for one page, once, and not for long. */
export function shareShelf(now = () => Date.now()) {
  /** @type {{ words: string, at: number } | null} */
  let held = null;
  return {
    /** @param {string} words */
    put(words) { held = words ? { words, at: now() } : null; },
    take() { const h = held; held = null; return h && now() - h.at < SHARE_IN_MS ? h.words : null; }
  };
}

/** The page's side: asks the worker once. null: there was nothing, or no worker answered in time. @returns {Promise<string | null>} */
export async function takeShared(ms = 3000) {
  const sw = navigator.serviceWorker?.controller;
  if (!sw) return null;
  const { port1, port2 } = new MessageChannel();
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let t;
  try {
    return await new Promise((done) => {
      port1.onmessage = (e) => done(typeof e.data === 'string' && e.data ? e.data : null);
      t = setTimeout(() => done(null), ms);
      sw.postMessage({ type: TAKE }, [port2]);
    });
  } finally { clearTimeout(t); port1.close(); }
}
