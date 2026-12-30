import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { env } from '$lib/server/private-env.js';
import { showcaseOn } from '$lib/server/showcase';
import { answerTask, dropTask, myTasks, type Result } from '$lib/server/grootman-task';
import { answerProTask, dropProTask, myProTasks } from '$lib/server/pro-task';
import { limited } from '$lib/server/ratelimit';

/** BM-31 (F157; F360): the tasks his grootman or his professional set him, and his answer. Signed out, a demo build shows one made-up offer, labelled. */
const HERE = '/better-man/tasks/offer';
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { signedIn: false, failed: false, tasks: [], demo: showcaseOn(env) };
  try { return { signedIn: true, failed: false, tasks: (await Promise.all([myProTasks(locals.session.accountId), myTasks(locals.session.accountId)])).flat(), demo: false }; }
  catch { return { signedIn: true, failed: true, tasks: [], demo: false }; }
};

const Answer = z.object({ task: z.uuid(), tell: z.string().optional() });
const act = (job: (me: string, id: string, tell: boolean) => Promise<Result>): Actions[string] => async ({ locals, request }) => {
  if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(HERE)}`);
  const me = locals.session.accountId, p = Answer.safeParse(Object.fromEntries(await request.formData()));
  if (await limited(`task-answer:${me}`, 60, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing changed. Try again in an hour.' });
  let r: Result;
  try { r = p.success ? await job(me, p.data.task, p.data.tell === 'on') : { ok: false, reason: 'changed' }; } catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
  return r.ok ? { done: true } : fail(409, { message: 'This changed while you were looking. Here is how it stands now.' });
};
/** one id belongs to one of the two; the other answers that nothing changed */
const same = (r: { ok: boolean }): Result => (r.ok ? { ok: true } : { ok: false, reason: 'changed' });
const either = async (ask: (f: typeof answerTask | typeof answerProTask) => Promise<{ ok: boolean }>): Promise<Result> => { const r = await ask(answerTask); return r.ok ? { ok: true } : same(await ask(answerProTask)); };
export const actions: Actions = {
  accept: act((me, id) => either((f) => f(me, id, 'yes'))),
  decline: act((me, id) => either((f) => f(me, id, 'no'))),
  done: act((me, id, tell) => either((f) => f(me, id, 'done', tell))),
  tell: act((me, id) => either((f) => f(me, id, 'tell'))),
  drop: act(async (me, id) => { const r = await dropTask(me, id); return r.ok ? r : same(await dropProTask(me, id)); })
};
