// What the app does only when a man presses for it, kept out of the first load (F39). Each says how it ended; the app shows it.
import { BOOKINGS_FLOW, changeBooking, loadMyBookings, when } from './bookings-flow.js';

/** One paper of a professional who applies. '' when it is attached, else what to tell him. */
export async function attachPaper(kind: string, file: File): Promise<string> {
  if (file.size > 5 * 1024 * 1024) return 'That file is over 5 MB. A smaller scan or photo works.';
  const fd = new FormData();
  fd.append('kind', kind); fd.append('file', file, file.name);
  const res = await fetch('/api/expert/credentials', { method: 'POST', body: fd, signal: AbortSignal.timeout(240_000) }); // 5 MB on a slow line (200 kbit/s up) takes 210 s; at 30 s it could never be done
  const r = (await res.json().catch(() => null)) as { ok?: boolean; reason?: string } | null;
  return r?.ok ? '' : r?.reason === 'bad_type' ? 'Use a PDF, JPG or PNG.' : r?.reason === 'bad_size' ? 'That file is over 5 MB.' : 'Could not attach that file. Try again.';
}

type Session = { memberHandle: string; status: string; startsAt: string | null };
/** A professional opens his next session: its conversation, the man he can't write to yet, or none. */
export async function nextSession(api: (path: string) => Promise<{ ok?: boolean; bookings?: Session[]; threads?: { id: string; handle: string }[] } | null>): Promise<{ thread: string } | { notYet: string } | null> {
  const r = await api('/api/expert/bookings'), list = r?.ok ? r.bookings ?? [] : [], at = (b: Session) => Date.parse(b.startsAt ?? '');
  const next = list.filter((b) => b.status === 'confirmed' && at(b) > Date.now() - 3600_000).sort((a, b) => at(a) - at(b))[0] ?? list[0];
  if (!next) return null;
  const box = await api('/api/dm');
  const thread = (box?.ok ? box.threads ?? [] : []).find((t) => t.handle.toLowerCase() === next.memberHandle.toLowerCase());
  return thread ? { thread: thread.id } : { notYet: next.memberHandle };
}

export type Ask = { expertHandle: string; mode: string; day: string; time: string; at: string };
/**
 * L968: a request for a session. No clear answer may mean it was saved, so his bookings are read before anything is said, and
 * before another is sent. `unsure`: the request to this professional that never got a clear answer.
 * `reason` is the server's own refusal; `say` the words when there was none; `see` shows the way to his bookings.
 */
export async function askToBook(fetchFn: typeof fetch, b: Ask, unsure: Ask | null): Promise<{ ok?: true; reason?: string; say?: string; see?: true; unsure?: Ask }> {
  const words = BOOKINGS_FLOW.ask;
  const find = async (x: Ask) => {
    const r = await loadMyBookings(fetchFn);
    if (r.state !== 'ok') return null; // not known
    return r.bookings.find((k) => (k.status === 'requested' || k.status === 'confirmed') && k.expertHandle.toLowerCase() === x.expertHandle.toLowerCase() && Date.parse(k.startsAt ?? '') === Date.parse(x.at)) ?? false;
  };
  if (unsure) {
    const was = await find(unsure);
    if (was === null) return { say: BOOKINGS_FLOW.why.offline, see: true, unsure };
    if (was) return Date.parse(unsure.at) === Date.parse(b.at) ? { say: words.found, see: true } : { say: words.earlier.replace('{when}', when(was)), see: true };
  }
  const r = await changeBooking(fetchFn, { ...b });
  if (r.ok) return { ok: true };
  if (r.reason !== 'offline' && r.reason !== 'slot_taken') return { reason: r.reason };
  const is = await find(b);
  if (is) return { say: words.found, see: true };
  if (r.reason === 'slot_taken') return { reason: r.reason };
  return is === null ? { say: BOOKINGS_FLOW.why.offline, see: true, unsure: b } : { say: words.still, unsure: b }; // it may still be on its way: looked up again before the next one
}
