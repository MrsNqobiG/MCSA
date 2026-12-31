import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { confirmTask, removeTask, setTask, TASKS, tasksFor, type Result } from '$lib/server/grootman-task';
import { pausedNow } from '$lib/server/grootman-pause';
import { limited } from '$lib/server/ratelimit';
import { dayFromNow } from '$lib/sa-time';

/** GM-47 Set a task (F157), with his part of BM-32. Only this man's own grootman can open it: for anybody else it is not there. */
const here = (id: string) => `/grootman/task/${id}`;
const known = (id: string) => { if (!z.uuid().safeParse(id).success) throw error(404, 'Not found'); return id; };
const who = (locals: App.Locals, id: string) => { if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(here(known(id)))}`); return locals.session.accountId; };

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  const me = who(locals, params.id);
  setHeaders({ 'cache-control': 'no-store' });
  if (await pausedNow(me)) throw redirect(303, '/grootman'); // GM-33 (F160): that page says why nothing here opens
  const view = await tasksFor(me, known(params.id));
  if (!view) throw error(404, 'Not found');
  return { ...view, kinds: TASKS.kinds.map(({ id, name }) => ({ id, name })), most: TASKS.mostAtOnce, letters: TASKS.mostLetters, first: dayFromNow(0), last: dayFromNow(60) };
};

const SAID: Record<Extract<Result, { ok: false }>['reason'], string> = {
  not_yours: 'This is not there any more.',
  closed: "You can't set him a task right now. Nothing was sent.",
  full: `He has ${TASKS.mostAtOnce} from you already. Take one off first. Nothing was sent.`,
  bad: 'Pick what kind of task it is, and write one short line. Nothing was sent.',
  changed: 'This changed while you were looking. Here is how it stands now.'
};
const act = (job: (me: string, id: string, raw: Record<string, FormDataEntryValue>) => Promise<Result>): Actions[string] => async ({ locals, params, request }) => {
  const id = known(params.id ?? ''), me = who(locals, id), raw = Object.fromEntries(await request.formData());
  const kept = { kind: String(raw.kind ?? '').slice(0, 30), line: String(raw.line ?? '').slice(0, 1000), day: String(raw.day ?? '').slice(0, 10) };
  if (await limited(`groot-task:${me}`, 30, 60 * 60 * 1000)) return fail(429, { ...kept, message: 'That was a lot at once. Nothing was sent. Try again in an hour.' });
  let r: Result;
  try { r = await job(me, id, raw); } catch { return fail(503, { ...kept, message: 'MCSA could not save that. Nothing was sent. Try again.' }); }
  if (!r.ok) return fail(r.reason === 'changed' ? 409 : 400, { ...kept, message: SAID[r.reason] });
  throw redirect(303, here(id));
};
const Task = z.object({ kind: z.string().max(30), line: z.string().max(1000), day: z.union([z.literal(''), z.iso.date()]).optional(), ref: z.union([z.literal(''), z.uuid()]).optional() });
const inTime = (d: string) => d >= dayFromNow(0) && d <= dayFromNow(60);
export const actions: Actions = {
  set: act(async (me, id, raw) => { const p = Task.safeParse(raw); return p.success && (!p.data.day || inTime(p.data.day)) ? setTask(me, id, { kind: p.data.kind, line: p.data.line, day: p.data.day || null }, p.data.ref || undefined) : { ok: false, reason: 'bad' }; }),
  remove: act((me, id, raw) => (z.uuid().safeParse(raw.task).success ? removeTask(me, id, String(raw.task)) : Promise.resolve({ ok: false, reason: 'changed' }))),
  confirm: act((me, id, raw) => (z.uuid().safeParse(raw.task).success ? confirmTask(me, id, String(raw.task)) : Promise.resolve({ ok: false, reason: 'changed' })))
};
