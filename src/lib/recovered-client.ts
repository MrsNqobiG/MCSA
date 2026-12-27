// G34 (MS-05, N32, N14): reads and one switch for recovered pages. A failure is an 'error' state, never an empty
// answer, and a switch counts as saved only when the server sends the saved value back.
import { noteSignal } from './dead-zone';

const TIMEOUT_MS = 12_000;
/**
 * ST-17: whether MCSA answered, noted on the phone for its dead-zone forecast (nothing is sent). JSON is our answer, also when it
 * is an error: a busy server is not a lost signal (F154). A page that is not ours (a data-bundle wall) is no signal to him. Any
 * other 5xx (a gateway's) says nothing about his signal, so nothing is noted. The request's own outcome is untouched.
 */
const asked = async (job: Promise<Response>): Promise<Response> => {
  let r: Response;
  try { r = await job; } catch (e) { noteSignal(false); throw e; }
  const ours = (r.headers.get('content-type') ?? '').includes('json');
  if (ours || r.status < 500) noteSignal(ours);
  return r;
};
export type Failed = { state: 'signed_out' } | { state: 'not_found' } | { state: 'error' };

export async function read(fetchFn: typeof fetch, url: string): Promise<{ state: 'ok'; body: Record<string, unknown> } | Failed> {
  try {
    const r = await asked(fetchFn(url, { signal: AbortSignal.timeout(TIMEOUT_MS) }));
    if (r.status === 401) return { state: 'signed_out' };
    if (r.status === 404) return { state: 'not_found' };
    const body = await r.json();
    if (body?.reason === 'banned') location.assign('/banned'); // F200: he reads why, not "could not load"
    if (r.ok && body?.reason === 'signed_out') return { state: 'signed_out' }; // L769
    return r.ok && body?.ok === true ? { state: 'ok', body } : { state: 'error' };
  } catch {
    return { state: 'error' };
  }
}

/** A change sent to the server: ok only when it says ok; 'offline' when it never answered, so nothing is known to have changed. */
export type Sent = { ok: true; body: Record<string, unknown> } | { ok: false; reason: string; message?: string; /** F260: what stands on the server, when he changed it on another phone */ now?: unknown };
export async function send(fetchFn: typeof fetch, method: 'POST' | 'PATCH' | 'DELETE', url: string, body?: unknown): Promise<Sent> {
  try {
    const r = await asked(fetchFn(url, {
      method,
      ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    }));
    const j = (await r.json().catch(() => null)) as Record<string, unknown> | null;
    if (r.ok && j?.ok === true) return { ok: true, body: j };
    return { ok: false, reason: typeof j?.reason === 'string' ? j.reason : 'error', ...(typeof j?.message === 'string' ? { message: j.message } : {}), ...(j?.now === undefined ? {} : { now: j.now }) };
  } catch {
    return { ok: false, reason: 'offline' };
  }
}

export type ThreadInfo = { state: 'ok'; handle: string; met: string | null; blockedByMe: boolean } | Failed;
export async function loadThreadInfo(fetchFn: typeof fetch, id: string): Promise<ThreadInfo> {
  const r = await read(fetchFn, `/api/dm/${encodeURIComponent(id)}/info`);
  if (r.state !== 'ok') return r;
  const { handle, met, blockedByMe } = r.body;
  return typeof handle === 'string' && handle ? { state: 'ok', handle, met: String(met), blockedByMe: blockedByMe === true } : { state: 'error' };
}

export type SwitchKey = 'notify' | 'showOnProfile';
export type RoomSwitch = { id: string; name: string; notify: boolean; showOnProfile: boolean; neverOnProfile: boolean };
export async function loadRoomSwitches(fetchFn: typeof fetch): Promise<{ state: 'ok'; rooms: RoomSwitch[] } | Failed> {
  const r = await read(fetchFn, '/api/rooms/prefs');
  if (r.state !== 'ok') return r;
  return Array.isArray(r.body.rooms) ? { state: 'ok', rooms: r.body.rooms as RoomSwitch[] } : { state: 'error' };
}

/** The value the server saved, or null when nothing is known to be saved. */
export async function saveRoomSwitch(fetchFn: typeof fetch, roomId: string, key: SwitchKey, on: boolean): Promise<boolean | null> {
  try {
    const r = await fetchFn('/api/rooms/prefs', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ roomId, key, on }),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    const j = await r.json();
    return r.ok && j?.ok === true && typeof j.prefs?.[key] === 'boolean' ? j.prefs[key] : null;
  } catch {
    return null;
  }
}
