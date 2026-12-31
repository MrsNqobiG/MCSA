import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { callOff, checkInView, RULES, sayYes, suggest, TIMES, type Result } from '$lib/server/grootman-check-in';
import { limited } from '$lib/server/ratelimit';
import { dayFromNow } from '$lib/sa-time';

/** GM-13 Plan a check-in (F153). Only the two men of the pair can open it: for anybody else it is not there. */
const here = (id: string) => `/grootman/check-in/${id}`;
const known = (id: string) => { if (!z.uuid().safeParse(id).success) throw error(404, 'Not found'); return id; };
const who = (locals: App.Locals, id: string) => { if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(here(known(id)))}`); return locals.session.accountId; };

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  const me = who(locals, params.id);
  setHeaders({ 'cache-control': 'no-store' });
  const view = await checkInView(me, known(params.id));
  if (!view) throw error(404, 'Not found');
  return { ...view, times: TIMES, first: dayFromNow(0), last: dayFromNow(RULES.mostDaysAhead), minutes: RULES.remindMinutes };
};

const Pick = z.object({ day: z.iso.date(), time: z.string().max(5), remind: z.string().optional(), seen: z.union([z.literal(''), z.uuid()]).optional() }), One = z.object({ plan: z.uuid(), remind: z.string().optional() });
const SAID: Record<Extract<Result, { ok: false }>['reason'], string> = {
  not_yours: 'This is not there any more.',
  closed: "You can't plan a time with him right now. Nothing changed.",
  bad_time: `Pick a time that is still to come, up to ${RULES.mostDaysAhead} days from now.`,
  changed: 'This changed while you were looking. Here is how it stands now.'
};
const act = (job: (me: string, id: string, raw: Record<string, FormDataEntryValue>) => Promise<Result | null>): Actions[string] => async ({ locals, params, request }) => {
  const id = known(params.id ?? ''), me = who(locals, id), raw = Object.fromEntries(await request.formData());
  const kept = { day: String(raw.day ?? '').slice(0, 10), time: String(raw.time ?? '').slice(0, 5) };
  if (await limited(`groot-check-in:${me}`, 20, 60 * 60 * 1000)) return fail(429, { ...kept, message: 'That was a lot at once. Nothing changed. Try again in an hour.' });
  let r: Result | null;
  try { r = await job(me, id, raw); } catch { return fail(503, { ...kept, message: 'MCSA could not save that. Nothing changed. Try again.' }); }
  if (!r) return fail(400, { ...kept, message: 'Pick a day and a time.' });
  if (!r.ok) return fail(r.reason === 'changed' ? 409 : 400, { ...kept, message: SAID[r.reason] });
  throw redirect(303, here(id));
};
export const actions: Actions = {
  suggest: act(async (me, id, raw) => { const p = Pick.safeParse(raw); return p.success ? suggest(me, id, p.data.day, p.data.time, p.data.remind === 'on', p.data.seen) : null; }),
  yes: act(async (me, id, raw) => { const p = One.safeParse(raw); return p.success ? sayYes(me, id, p.data.plan, p.data.remind === 'on') : null; }),
  off: act(async (me, id, raw) => { const p = One.safeParse(raw); return p.success ? callOff(me, id, p.data.plan) : null; })
};
