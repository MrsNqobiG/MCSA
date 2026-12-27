// F11 (N100): his welcome card and the cards new men chose to share.
import { read, type Failed } from './recovered-client';

type Mine = { handle: string; rooms: string[]; shared: boolean; showRooms: boolean; standing: 'open' | 'ran' | 'late' | 'leaving'; towards: string; crewsOnly: boolean };
type NewMan = { handle: string; rooms: string[]; mine: boolean; welcomed: boolean; towards: string };
export type Welcome = { state: 'ok'; card: Mine; strip: NewMan[]; more: boolean } | { state: 'members_only' } | Failed;
export async function loadWelcome(f: typeof fetch, query = ''): Promise<Welcome> {
  const r = await read(f, `/api/welcome${query}`);
  if (r.state !== 'ok') return r;
  if (r.body.membersOnly) return { state: 'members_only' };
  return r.body.card ? { state: 'ok', card: r.body.card as Mine, strip: r.body.strip as NewMan[], more: r.body.more === true } : { state: 'error' };
}
