/**
 * jobs.ts — F498 (operator, 30 Dec 2026: "Keep them encrypted"): what he pressed on a page that needs MCSA, with no signal. It waits on this
 * phone, encrypted (private-store.js, the same store as his unfinished words, one set per man), goes once when there is an answer, and is
 * deleted at log-out. One road for every such page: the job is the page's own form, sent again just as it was.
 * Sent once: every action it is used for takes the same press twice (a reference, or a state that is already so).
 * Whose it is: each job carries the short mark of the man who pressed it (private-wipe.js tagOf); the server refuses it if somebody else is
 * signed in by then (src/lib/server/as-guard.ts). Nothing is logged, and no other page is told what waits.
 */
import { deserialize, type SubmitFunction } from '$app/forms';
import { inTurn, privateStore } from './private-store.js';
import { cookieMan, whose } from './private-wipe.js';

const store = privateStore('mcsa-drafts'), FLAG = 'mcsa.jobs.v1', MOST = 40;
/** `job`: what it answers, so a later choice about the same thing takes its place. `no`: MCSA said no, in its own words. */
export type Job = { job: string; what: string; href: string; url: string; fields: [string, string][]; json?: true; /** another way than POST */ via?: 'DELETE'; /** a no that means it had gone already */ fine?: string; as: string; at: number; tried?: true; no?: string };
export type Kept = Job & { id: number };
type Result = Parameters<Exclude<Awaited<ReturnType<SubmitFunction>>, void>>[0]['result'];
/** Nothing came back, or MCSA fell over: only then is a press kept. A clear no never is. */
export const noAnswer = (r: Result): boolean => r.type === 'error' && !(r.status && r.status < 500);
const flag = (on: boolean) => { try { if (on) { localStorage.setItem(FLAG, '1'); dispatchEvent(new Event('mcsa:later')); } else localStorage.removeItem(FLAG); } catch { /* storage is blocked: it goes when he opens the page */ } };
export const jobs = async (): Promise<Kept[]> => (await store.list()).records.flatMap((r) => (typeof r.value.job === 'string' ? [{ ...(r.value as Job), id: r.id }] : [])).sort((a, b) => a.id - b.id);
/** F514, F516: the buttons on posts that wait here, as he left them: laid over what MCSA last said, so a kept press never looks undone */
export const waitingPresses = async (): Promise<{ id: string; key: 'myRespect' | 'mySolidarity' | 'mySaved'; on: boolean }[]> => (await jobs().catch(() => [])).flatMap((j) => {
  const [k, id, kind] = j.job.split(':'); if (j.no !== undefined || (k !== 'react' && k !== 'save')) return [];
  return [{ id, key: k === 'save' ? 'mySaved' as const : kind === 'respect' ? 'myRespect' as const : 'mySolidarity' as const, on: JSON.parse(j.fields[0][1]).on === true }];
});
const inStore = <T>(job: () => Promise<T>): Promise<T> => inTurn('mcsa-drafts', job);

/** Kept, or false: this phone can't say whose it is, is full, or blocks storage. Then the page keeps his words where he wrote them. */
export async function keepJob(j: Omit<Job, 'as' | 'at' | 'no'>): Promise<boolean> {
  try {
    await store.list(); // opening it names the man who has just signed in
    const w = whose(), as = cookieMan() ?? w.men[w.now];
    if (!as) return false;
    await inStore(async () => {
      const all = await jobs(), old = all.filter((x) => x.job === j.job);
      if (all.length - old.length >= MOST) throw new Error('full');
      await store.add({ ...j, as, at: Date.now() } satisfies Job);
      for (const o of old) await store.remove(o.id);
    });
    flag(true);
    return true;
  } catch { return false; }
}
/** He takes it back, or has read the no. false: it had gone already. */
export const dropJob = (id: number): Promise<boolean> => inTurn('mcsa-jobs', async () => { const there = (await jobs()).some((j) => j.id === id); await store.remove(id); return there; });
/** What it was about is gone from his phone (a Plan he deletes): an ask about it goes too, sent or refused. */
export const dropJobsAbout = (job: string): Promise<void> => inTurn('mcsa-jobs', async () => { for (const j of await jobs()) if (j.job === job) await store.remove(j.id); });

/** 'ok': MCSA has it. 'later': no answer, or not now. 'stop': he has to sign in first. Anything else is MCSA's no. */
async function once(f: typeof fetch, j: Job): Promise<'ok' | 'later' | 'stop' | { no: string }> {
  try {
    const body = new FormData(); for (const [k, v] of j.fields) body.append(k, v);
    const r = await f(j.url, { method: j.via ?? 'POST', cache: 'no-store', signal: AbortSignal.timeout(12_000), body: j.json ? j.fields[0][1] : body,
      headers: { accept: 'application/json', 'x-mcsa-as': j.as, ...(j.json ? { 'content-type': 'application/json' } : { 'x-sveltekit-action': 'true' }) } });
    if (r.status >= 500 || r.status === 429 || r.status === 408) return 'later';
    const text = await r.text(), a = JSON.parse(text) as { ok?: boolean; reason?: string; message?: string; type?: string; status?: number; location?: string };
    if (a.reason === 'signed_out' || a.reason === 'other_man' || r.status === 401) return 'stop';
    if (a.type === undefined) return a.ok === true || (j.fine && a.reason === j.fine) ? 'ok' : { no: a.message ?? '' };
    if (a.type === 'redirect') return /^\/(signin|mfa|banned)/.test(a.location ?? '') ? 'stop' : 'ok';
    if (a.type === 'success') return 'ok';
    if ((a.status ?? 0) >= 500 || a.status === 429) return 'later';
    if (a.status === 401) return 'stop';
    const d = a.type === 'failure' ? (deserialize(text) as { data?: { message?: unknown } }).data : undefined;
    return { no: typeof d?.message === 'string' ? d.message : '' };
  } catch { return 'later'; }
}
/** What waits goes, oldest first, one sender at a time across tabs. */
export const sendJobs = (f: typeof fetch): Promise<boolean> => inTurn('mcsa-jobs', async () => {
  let pressed = false; // F514, F516: a Respect or a save went, so the wall reads its posts again
  for (const { id } of await jobs()) {
    const j = (await jobs()).find((x) => x.id === id); // read again: taken back or changed since is not sent
    if (!j || j.no !== undefined) continue;
    if (!j.tried) await store.update(id, (v) => ({ ...v, tried: true })); // written first: an answer can get lost
    const r = await once(f, j);
    if (r === 'stop') break;
    if (r === 'ok') { await store.remove(id); pressed ||= /^(react|save):/.test(j.job); } else if (r !== 'later') await store.update(id, (v) => ({ ...v, no: r.no }));
  }
  if (!(await jobs()).some((j) => j.no === undefined)) flag(false);
  return pressed;
});
