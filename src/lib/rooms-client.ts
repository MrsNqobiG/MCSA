// F10: a room's rules, pins and weekly Fireside (MJ-04, N11), from the server.
import { read, type Failed } from './recovered-client';

type Weekly = { state: 'upcoming' | 'live' | 'ended' | 'no_moderator'; held: boolean; day: string; time: string; questions: string[]; startsAt: string; openedAt: string | null; endsAt: string | null };
type Pin = { id: string; title: string; url: string | null; postId: string | null; byRole: string };
type About = { name: string; heldBy: string | null; own: boolean; rules: string[]; house: string[]; pins: Pin[]; weekly: Weekly | null; /** F196 */ waits: { links: boolean; words: boolean } };
type Word = { id: string; handle: string; mine: boolean; body: string; createdAt: string };
type WeeklyPage = { room: { id: string; name: string }; weekly: Weekly | null; words: Word[] };

const at = (id: string, what: string) => `/api/rooms/${encodeURIComponent(id)}/${what}`;
export async function loadAbout(f: typeof fetch, id: string): Promise<{ state: 'ok'; about: About } | Failed> {
  const r = await read(f, at(id, 'about'));
  return r.state === 'ok' ? { state: 'ok', about: r.body as unknown as About } : r;
}
export async function loadWeekly(f: typeof fetch, id: string): Promise<{ state: 'ok'; page: WeeklyPage } | Failed> {
  const r = await read(f, at(id, 'weekly'));
  return r.state === 'ok' ? { state: 'ok', page: r.body as unknown as WeeklyPage } : r;
}
export const roomHref = (id: string) => `/?screen=room&room=${encodeURIComponent(id)}`;
