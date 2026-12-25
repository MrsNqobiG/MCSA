// F199 (ON-21 to ON-23): the phone's side of asking the brothers for a new avatar. Nothing counts as done until the server said so.
import { read, type Failed } from './recovered-client';
import type { AskCard, MyAsk } from './server/avatar-vote';
export type { AskCard, MyAsk };
export async function loadMine(f: typeof fetch): Promise<{ state: 'ok'; mine: MyAsk } | Failed> {
  const r = await read(f, '/api/avatar/ask');
  return r.state === 'ok' ? { state: 'ok', mine: r.body.mine as MyAsk } : r;
}
export async function loadAsks(f: typeof fetch, after?: string): Promise<{ state: 'ok'; asks: AskCard[]; more: boolean } | Failed> {
  const r = await read(f, '/api/avatar/votes' + (after ? `?after=${after}` : ''));
  return r.state === 'ok' ? { state: 'ok', asks: r.body.asks as AskCard[], more: r.body.more === true } : r;
}
