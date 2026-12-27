// F12/F13: the copies of his goals that other men have. Asked for by a signed-in page after it opens, so the /goals page the
// phone keeps for no signal (src/service-worker.ts) never holds a goal's words: that page outlives a log-out.
import { read, send } from '$lib/recovered-client';

export type Share = { shareId: string; title: string; cosignedAt: string | null; tweak: string | null; tweakLost?: boolean; titleLost: boolean };
export type Copies = { state: 'ok' | 'signed_out' | 'error'; hasGrootman: boolean; shares: Share[]; backers: { shareId: string; ref: string }[] };

export async function loadCopies(): Promise<Copies> {
  const r = await read(fetch, '/api/cosign');
  if (r.state !== 'ok') return { state: r.state === 'signed_out' ? 'signed_out' : 'error', hasGrootman: false, shares: [], backers: [] };
  return { state: 'ok', hasGrootman: r.body.hasGrootman === true, shares: r.body.shares as Share[], backers: r.body.backers as Copies['backers'] };
}

/** Every copy of this one goal. His grootman's is known by title only, so it is left out while another goal has the same one. */
export function copiesOf(goal: { title: string; ref?: string }, others: { title: string }[], c: Pick<Copies, 'shares' | 'backers'>): string[] {
  return [
    ...c.backers.filter((b) => goal.ref && b.ref === goal.ref).map((b) => b.shareId),
    ...(others.some((o) => o.title === goal.title) ? [] : c.shares.filter((s) => !s.titleLost && s.title === goal.title).map((s) => s.shareId))
  ];
}

/** L942: a copy whose name could not be read, and none found for this goal: it may be this one's, so nobody is told it is gone. */
export const maybeMissed = (goal: { title: string }, c: Pick<Copies, 'shares'>): boolean => c.shares.some((s) => s.titleLost) && !c.shares.some((s) => !s.titleLost && s.title === goal.title);

/** Asked when he deletes one. A copy we could not name may be a second one of this goal, also when another was found. */
export const mayStay = (c: Pick<Copies, 'shares'>): boolean => c.shares.some((s) => s.titleLost);

/** Take the copies back; true only when none is left ("not found" means it was gone already). */
export async function takeBackCopies(ids: string[]): Promise<boolean> {
  const all = await Promise.all(ids.map((id) => send(fetch, 'DELETE', `/api/cosign/${id}`)));
  return all.every((r) => r.ok || r.reason === 'not_found');
}
