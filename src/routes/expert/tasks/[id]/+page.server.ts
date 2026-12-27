import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { PRO_TASKS, confirmProTask, removeProTask, setProTask, tasksOf, type ProResult } from '$lib/server/pro-task';
import { limited } from '$lib/server/ratelimit';
import { recordStaffRead } from '$lib/server/staff-read';
import { dayFromNow } from '$lib/sa-time';

export const csr = false;
/** PR-50 (F360): one man in his care. For anybody else, and for a man who is not, it is not there. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const base = () => ({ kinds: PRO_TASKS.kinds.map(({ id, name }) => ({ id, name })), most: PRO_TASKS.mostAtOnce, letters: PRO_TASKS.maxLetters, hint: PRO_TASKS.hint, first: dayFromNow(0), last: dayFromNow(60) });
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals); let v;
  try { v = await tasksOf(me.accountId, params.id); if (v) await recordStaffRead(me, [params.id], 'booking'); } catch { return { ...base(), down: true, done: null, handle: '', full: false, tasks: [] }; }
  if (!v) throw error(404, 'There is no man in your care here now.');
  return { ...base(), down: false, done: url.searchParams.get('done'), ...v };
};
const Task = z.object({ kind: z.string().max(30), line: z.string().max(1000), day: z.union([z.literal(''), z.iso.date()]).optional() });
const Pick = z.object({ task: z.uuid() });
const inTime = (d: string) => d >= dayFromNow(0) && d <= dayFromNow(60);
const WHY: Record<string, string> = {
  none: 'He is not in your care now, so nothing was sent.', full: `He has ${PRO_TASKS.mostAtOnce} from you already. Take one off first. Nothing was sent.`,
  bad: `Pick what kind of task it is, and write one short line of at most ${PRO_TASKS.maxLetters} letters. Nothing was sent.`, changed: 'This changed while you were looking. Here is how it stands now.'
};
const act = (word: string, job: (me: string, man: string, raw: Record<string, FormDataEntryValue>) => Promise<ProResult>): Actions[string] => async ({ locals, params, request }) => {
  const me = expert(locals), man = params.id ?? '', raw = Object.fromEntries(await request.formData());
  const kept = { kind: String(raw.kind ?? '').slice(0, 30), line: String(raw.line ?? '').slice(0, 1000), day: String(raw.day ?? '').slice(0, 10) };
  if (await limited(`pro-task:${me.accountId}`, 60, 60 * 60 * 1000)) return fail(429, { ...kept, message: 'That was a lot at once. Nothing changed. Try again in an hour.' });
  let r: ProResult; try { r = await job(me.accountId, man, raw); } catch { return fail(503, { ...kept, message: 'MCSA didn\'t answer, so we can\'t say if it was saved. Your words are still below. Send them again: they count once.' }); }
  if (!r.ok) return fail(r.reason === 'changed' ? 409 : 400, { ...kept, message: WHY[r.reason] });
  throw redirect(303, `/expert/tasks/${man}?done=${word}`);
};
export const actions: Actions = {
  set: act('sent', async (me, man, raw) => { const p = Task.safeParse(raw); return p.success && (!p.data.day || inTime(p.data.day)) ? setProTask(me, man, { kind: p.data.kind, line: p.data.line, day: p.data.day || null }) : { ok: false, reason: 'bad' }; }),
  remove: act('removed', async (me, man, raw) => { const p = Pick.safeParse(raw); return p.success ? removeProTask(me, man, p.data.task) : { ok: false, reason: 'changed' }; }),
  confirm: act('confirmed', async (me, man, raw) => { const p = Pick.safeParse(raw); return p.success ? confirmProTask(me, man, p.data.task) : { ok: false, reason: 'changed' }; })
};
