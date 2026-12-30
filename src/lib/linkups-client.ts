// F446 (N12): the phone's side of crew link-ups. Nothing counts as done until the server said so, and nothing is kept on the phone.
import { read, send, type Failed, type Sent } from './recovered-client';
import type { LinkUp } from './server/crew-linkups';
import { crewWhyNot } from './crews-client';

export type { LinkUp };
export type Mine = { crews: { id: string; name: string }[]; linkups: LinkUp[] };
export async function loadLinkUps(f: typeof fetch): Promise<({ state: 'ok' } & Mine) | Failed> {
  const r = await read(f, '/api/linkups');
  if (r.state !== 'ok') return r;
  return Array.isArray(r.body.linkups) && Array.isArray(r.body.crews) ? { state: 'ok', ...(r.body as unknown as Mine) } : { state: 'error' };
}
const at = (id: string) => `/api/linkups/${encodeURIComponent(id)}`;
export const suggest = (f: typeof fetch, b: { crew: string; at: string; where: string; note: string; publicPlace: true; clientRef?: string }): Promise<Sent> => send(f, 'POST', '/api/linkups', b);
export const coming = (f: typeof fetch, id: string, yes: boolean): Promise<Sent> => send(f, 'POST', at(id), { coming: yes });
export const takeOff = (f: typeof fetch, id: string): Promise<Sent> => send(f, 'DELETE', at(id));

const WHY: Record<string, string> = {
  bad_time: 'Pick a day and a time.',
  too_soon: 'Pick a time at least a day from now. A person reads it first, and the men need time to plan.',
  too_far: 'Pick a day in the next 60 days.',
  too_many_linkups: 'You already have two link-ups coming up in this crew. Take one off first, or wait until one is over.',
  linkup_gone: 'This link-up is not on any more.'
};
export const linkupWhyNot = (what: string, reason: string): string => (WHY[reason] ? `${what} ${WHY[reason]}`.trim() : crewWhyNot(what, reason));
