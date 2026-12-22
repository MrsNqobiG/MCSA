// F19 (MS-12, ST-06): the phone's side of mutes and the counts switch.
import { read, send, type Failed, type Sent } from './recovered-client';

export type Quiet = { state: 'ok'; muted: string[]; counts: boolean } | Failed;
export async function loadQuiet(f: typeof fetch): Promise<Quiet> {
  const r = await read(f, '/api/mutes');
  return r.state !== 'ok' ? r : Array.isArray(r.body.muted) ? { state: 'ok', muted: r.body.muted.map(String), counts: r.body.counts === true } : { state: 'error' };
}
export const mute = (f: typeof fetch, handle: string, on: boolean): Promise<Sent> => send(f, 'POST', '/api/mutes', { handle, on });
export const saveCounts = (f: typeof fetch, counts: boolean): Promise<Sent> => send(f, 'PATCH', '/api/mutes', { counts });

export const notSaved = (reason: string): string =>
  reason === 'offline' ? "MCSA didn't answer, so we can't say if that was saved. Check your signal and try again."
  : reason === 'not_found' ? "Not saved. We can't find him."
  : reason === 'signed_out' ? 'Not saved. You are signed out. Sign in and try again.'
  : reason === 'rate_limited' ? "Not saved. You've changed this a lot in the last hour. Try again later."
  : 'Not saved. Try again in a moment.';
