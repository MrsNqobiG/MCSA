// N37 / MS-14, MS-12: the men he blocked or muted. F30: with no answer, the list as this phone last saw it, with what still
// waits here. A failure is an 'error' state, never an empty list or a false "unblocked".
import { actSafe, keepMen, mark, men, sendLater, type SafeDone } from './message-store';
import { read } from './recovered-client';

type Man = { handle: string; waits: 'on' | 'off' | null };
/** `old`: 0 the server's own answer; 1 no answer and this phone never saw the list; else when it last did */
export type Men = { state: 'ok'; who: string; men: Man[]; old: number } | { state: 'signed_out' } | { state: 'error' };
const URLS = { block: ['/api/dm/blocks', 'handles'], mute: ['/api/mutes', 'muted'] } as const;

export async function loadMen(f: typeof fetch, list: 'block' | 'mute'): Promise<Men> {
  const at = mark();
  await sendLater(f).catch(() => {}); // his waiting change first, so the list he sees has it
  const r = await read(f, URLS[list][0]), names = r.state === 'ok' ? r.body[URLS[list][1]] : null;
  if (r.state === 'signed_out') return r;
  const live = r.state === 'ok' && Array.isArray(names) && typeof r.body.me === 'string' ? { who: r.body.me, handles: names.filter((h): h is string => typeof h === 'string') } : null;
  if (live) await keepMen(live.who, list, live.handles, at).catch(() => {});
  const here = await men(list).catch(() => null);
  if (!live && !here) return { state: 'error' };
  const from = live ?? here!, waits = here?.who === from.who ? here.waits : new Map<string, boolean>();
  const all = [...(here?.who === from.who ? here.handles : []).filter((h) => waits.get(h.toLowerCase()) === true && !from.handles.includes(h)), ...from.handles];
  return { state: 'ok', who: from.who, men: all.map((handle) => { const w = waits.get(handle.toLowerCase()); return { handle, waits: w === undefined ? null : w ? 'on' : 'off' }; }), old: live ? 0 : here!.at || 1 };
}
export const change = (f: typeof fetch, list: 'block' | 'mute', who: string, handle: string, on: boolean): Promise<SafeDone> =>
  actSafe(f, { kind: list, who, at: Date.now(), handle, on });
