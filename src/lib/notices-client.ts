// F5 (MS-18..MS-21, MJ-06, MS-24): the phone's side of staff notices, the second look and "Why am I seeing this?".
import { read, send, type Failed, type Sent } from './recovered-client';
import type { Notice } from './server/notices';

export type { Notice };
export async function loadNotices(f: typeof fetch): Promise<{ state: 'ok'; notices: Notice[] } | Failed> {
  const r = await read(f, '/api/notices');
  if (r.state !== 'ok') return r;
  return Array.isArray(r.body.notices) ? { state: 'ok', notices: r.body.notices as Notice[] } : { state: 'error' };
}
export async function loadNotice(f: typeof fetch, id: string | null): Promise<{ state: 'ok'; notice: Notice } | Failed> {
  if (!id) return { state: 'not_found' };
  const r = await read(f, `/api/notices/${encodeURIComponent(id)}`);
  if (r.state !== 'ok') return r;
  const notice = r.body.notice as Notice | undefined;
  return notice && typeof notice.reason === 'string' ? { state: 'ok', notice } : { state: 'error' };
}
export const askSecondLook = (f: typeof fetch, id: string, answers: string[], note: string): Promise<Sent> => send(f, 'POST', `/api/notices/${encodeURIComponent(id)}/second-look`, { answers, ...(note.trim() ? { note: note.trim() } : {}) });

export type WhyLine = { id: string; text: string; why: string | null };
export async function loadWhy(f: typeof fetch, id: string | null): Promise<{ state: 'ok'; line: WhyLine } | Failed> {
  const r = await read(f, '/api/notifications');
  if (r.state !== 'ok') return r;
  const line = Array.isArray(r.body.notifications) ? (r.body.notifications as WhyLine[]).find((n) => n.id === id) : undefined;
  return line ? { state: 'ok', line } : { state: 'not_found' };
}

/** "Wed 23 Dec, 14:30", South African time, whatever the phone is set to */
export const whenSA = (iso: string): string => new Date(iso).toLocaleString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Johannesburg' });

/** a real room or wall by its name; a shoutout has none */
const where = (n: Notice): string => (n.room ? ` in ${n.room}` : '');
export const headline = (n: Notice): string => (n.kind === 'removal' ? `Your ${n.what} was removed` : n.kind === 'warning' ? `A warning about your ${n.what}` : `Posting paused${where(n)}`);
export const decided = (n: Notice): string => n.kind === 'removal'
  ? n.state === 'undone' ? `A second moderator undid the removal of your ${n.what}${where(n)}.` : `A moderator removed your ${n.what}${where(n)}. Other men can't see it.`
  : n.kind === 'warning' ? n.state === 'undone' ? `A second moderator took back this warning about your ${n.what}${where(n)}.` : `A moderator warned you about your ${n.what}${where(n)}. It stays up, and you can still post.`
  : n.state === 'undone' ? `A second moderator lifted this pause${where(n)}.` : n.state === 'ended' ? `This pause${where(n)} has ended.` : `You can't post${where(n)} for now. Every other room is open to you.`;
export const canAsk = (n: Notice): boolean => n.state === 'active' && !n.secondLook;
