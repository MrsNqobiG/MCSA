import { SHELL_PREFIX } from './offline-ready';
import { TOOLS } from './breathing.js';
import { BETTER_MAN_TOOLS, toolHref } from './better-man-tools.js';

/** the breathing tools, then the ones that are steps; each once, at the page that really opens */
export const AHEAD = [...new Set([...TOOLS.map((t: { id: string }) => '/tools/' + t.id), ...BETTER_MAN_TOOLS.tools.map((t) => toolHref(t))])];

/** F44 (N113 Offline-ready): the calm tools' pages, the same for everybody, kept beside the app's own files, so an update clears them too
 *  and they are saved again. Nothing about him: every tool or none. Returns how many are on the phone; null: this browser keeps nothing. */
export async function saveAhead(f: typeof fetch = fetch): Promise<{ kept: number; of: number } | null> {
  const of = AHEAD.length;
  try {
    const name = (await caches.keys()).filter((k) => k.startsWith(SHELL_PREFIX)).at(-1); // the newest: during an update the old one is about to go
    if (!name) return null;
    const shell = await caches.open(name);
    let kept = 0;
    for (const page of AHEAD) { // one after another: nothing he is doing waits behind it
      if (await shell.match(page)) { kept++; continue; }
      const res = await f(page, { signal: AbortSignal.timeout(8000) }).catch(() => null);
      if (!res) break; // no signal: the rest next time
      if (res.ok && !res.redirected) { await shell.put(page, res); kept++; }
    }
    return (await caches.has(name)) ? { kept, of } : null; // an update took it away meanwhile: it is done again (+layout.svelte)
  } catch { return null; }
}
