// F9: the phone's side of Man Power and Fireside challenges. A failure is never an empty answer.
import { read, send, type Failed, type Sent } from './recovered-client';
import type { MyManPower } from './server/man-power';
import type { ChallengePage, Fireside, Listed, Record_, Side } from './server/challenges';
import { whyNot } from './post-client';
import cfg from '../../config/man-power.v0.json';

export type { Side };
export const MAN_POWER = cfg;
type Home = { firesides: Fireside[]; on: Listed[]; season: string };
export type Board = { season: string; rows: ({ place: number; id: string; name: string } & Record_)[] };
type Got<K extends string, T> = Promise<({ state: 'ok' } & Record<K, T>) | Failed | { state: 'members_only' }>;
const get = async <K extends string, T>(f: typeof fetch, url: string, key: K): Got<K, T> => {
  const r = await read(f, url);
  if (r.state === 'ok' && r.body.membersOnly === true) return { state: 'members_only' };
  return r.state !== 'ok' ? r : r.body[key] ? ({ state: 'ok', [key]: r.body[key] } as { state: 'ok' } & Record<K, T>) : { state: 'error' };
};
const at = (id: string) => `/api/challenges/${encodeURIComponent(id)}`;

export const loadManPower = (f: typeof fetch) => get<'manPower', MyManPower>(f, '/api/man-power', 'manPower');
export const switchManPower = (f: typeof fetch, to: { on: true } | { on: false; keep: boolean }): Promise<Sent> => send(f, 'PATCH', '/api/man-power', to);
export const loadHome = (f: typeof fetch) => get<'home', Home>(f, '/api/challenges', 'home');
export const loadBoard = (f: typeof fetch) => get<'board', Board>(f, '/api/challenges?board', 'board');
export const loadChallenge = (f: typeof fetch, id: string) => get<'challenge', ChallengePage>(f, at(id), 'challenge');
export const sendTo = (f: typeof fetch, from: string, to: string, theme: string): Promise<Sent> => send(f, 'POST', '/api/challenges', { from, to, theme });
export const answerInvite = (f: typeof fetch, id: string, act: 'accept' | 'hide'): Promise<Sent> => send(f, 'POST', at(id), { act });
export const takePart = (f: typeof fetch, id: string, play: Side | null, cheer: Side | null): Promise<Sent> => send(f, 'POST', at(id), { play, cheer });

const WHY: Record<string, string> = {
  busy: 'One of these two Firesides is already busy with a challenge. One at a time.',
  sent_enough: 'You sent enough for today. Try again tomorrow.',
  asked_lately: 'You asked them a few days ago and nobody said yes. Try another Fireside, or ask again next week.',
  not_allowed: 'Only a man in that Fireside can do that.',
  too_late: 'The time for that is over.',
  one_cheer: 'You are already cheering in another challenge. From outside, it is one at a time.',
  not_found: 'It is not there any more.',
  members_only: 'Challenges are for members.'
};
export const challengeWhyNot = (what: string, reason: string): string => (WHY[reason] ? `${what} ${WHY[reason]}` : whyNot(what, reason));

/** "4 days left", "Ends today". */
export function timeLeft(iso: string, now = Date.now()): string {
  const h = (Date.parse(iso) - now) / 3_600_000;
  return h <= 0 ? 'Finished' : h < 1 ? 'Less than an hour left' : h < 24 ? `${Math.floor(h)} ${Math.floor(h) === 1 ? 'hour' : 'hours'} left` : `${Math.ceil(h / 24)} days left`;
}
export const recordWords = (r: Record_ | null): string => (r ? `${r.wins} won, ${r.draws} drawn, ${r.losses} lost` : 'No challenges yet this season');

/** BM-25: what he just earned, in words, or '' when nothing was. */
export function earnedLine(x: unknown): string {
  const e = x as { points?: unknown; did?: unknown; dayFull?: unknown } | null | undefined;
  if (typeof e?.points !== 'number' || typeof e.did !== 'string') return '';
  return `+${e.points} Man Power for ${e.did}.${e.dayFull === true ? " That's today's Man Power. More tomorrow." : ''}`;
}
