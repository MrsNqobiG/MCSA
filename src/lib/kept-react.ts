/**
 * F514, F516 (X-04): a Respect, a Solidarity or a post he saves that got no answer. It waits on his phone with what else he pressed (jobs.ts: encrypted, his own, gone at
 * log-out) and goes once. A newer press on the same button always takes its place, so an old choice can never land after a new one.
 * What is kept says which button and which post by its number; never the post's words, its room or its writer.
 */
import { dropJobsAbout, keepJob, waitingPresses } from './jobs';
import { react, save } from './post-client';
import { SYSTEM_RESILIENCE } from './system-resilience.js';

export const KEPT_LINE = SYSTEM_RESILIENCE.reactBar.line, LOST_LINE = SYSTEM_RESILIENCE.reactLostBar.line;
export type Reacted = { state: 'saved' | 'kept' | 'lost' | 'old' } | { state: 'no'; reason: string };
const NAME = { respect: 'Respect', solidarity: 'Solidarity' } as const, presses = new Map<string, number>();

/** `fine` where it is kept: a post that has gone meanwhile leaves nothing for him to do */
export const reactJob = (id: string, kind: 'respect' | 'solidarity', on: boolean) => ({ job: `react:${id}:${kind}`, what: on ? `${NAME[kind]} for a post` : `Take back ${NAME[kind]}`, url: `/api/posts/${id}/react` });
/** F516: keeping a post to read again, or taking it out */
export const saveJob = (id: string, on: boolean) => ({ job: `save:${id}`, what: on ? 'A post to save' : 'A post to take out of Saved', url: '/api/saved' });
export const noReply = (reason: string): boolean => ['offline', 'error', 'busy'].includes(reason);

/** 'kept': waits here. 'lost': no answer, and this phone can't keep it. 'old': he pressed the same button again meanwhile. 'no': MCSA said no. */
async function pressOrKeep({ job, what, url }: ReturnType<typeof saveJob>, id: string, body: unknown, go: () => ReturnType<typeof save>): Promise<Reacted> {
  const mine = (presses.get(job) ?? 0) + 1; presses.set(job, mine);
  const old = () => presses.get(job) !== mine;
  let waits = false; try { waits = !!localStorage.getItem('mcsa.jobs.v1'); } catch { /* storage is blocked: nothing can wait */ }
  if (waits) await dropJobsAbout(job).catch(() => {});
  const r = await go();
  if (old()) return { state: 'old' };
  if (r.ok) return { state: 'saved' };
  if (!noReply(r.reason)) return { state: 'no', reason: r.reason };
  const kept = await keepJob({ job, what, href: `/posts/${id}`, url, fields: [['json', JSON.stringify(body)]], json: true, fine: 'not_found', tried: true });
  if (old() && kept) await dropJobsAbout(job).catch(() => {});
  return { state: kept ? 'kept' : 'lost' };
}
export const reactOrKeep = (f: typeof fetch, id: string, kind: 'respect' | 'solidarity', on: boolean): Promise<Reacted> => pressOrKeep(reactJob(id, kind, on), id, { kind, on }, () => react(f, id, kind, on));
/** The save button on the wall and on Saved. `ok` false: the button stays as it was, and the caller says so. */
export async function saveOnWall(id: string, on: boolean): Promise<{ ok: boolean; kept: boolean }> {
  const { state } = await pressOrKeep(saveJob(id, on), id, { postId: id, on }, () => save(fetch, id, on)), kept = state === 'kept';
  if (kept) await import('./app-notice').then((m) => m.tell('react')).catch(() => {});
  return { ok: kept || state === 'saved', kept };
}

/** F521: posts he took out of Saved while his press still waits here: MCSA's list has them until it goes */
export const takenOut = async (): Promise<string[]> => { try { if (!localStorage.getItem('mcsa.jobs.v1')) return []; } catch { return []; } return (await waitingPresses()).flatMap((w) => (w.key === 'mySaved' && !w.on ? [w.id] : [])); };

type Wall = { state: { reacted: Record<string, { respect?: boolean; sol?: boolean }> }; setState: (to: (s: Wall['state']) => Partial<Wall['state']>) => void };
/** The wall and a rally: the button has turned already. It turns back when nothing was kept, and he is told either way. */
export async function onWall(home: Wall, id: string, kind: 'respect' | 'solidarity', on: boolean): Promise<{ ok: boolean }> {
  const r = await reactOrKeep(fetch, id, kind, on);
  if (r.state === 'saved' || r.state === 'old') return { ok: r.state === 'saved' };
  if (r.state !== 'kept') home.setState((s) => ({ reacted: { ...s.reacted, ['r:' + id]: { ...s.reacted['r:' + id], [kind === 'respect' ? 'respect' : 'sol']: !on } } }));
  await import('./app-notice').then((m) => m.tell(r.state === 'kept' ? 'react' : 'reactLost'));
  return { ok: false };
}
