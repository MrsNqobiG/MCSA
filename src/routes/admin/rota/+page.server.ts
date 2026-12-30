import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { DUTIES, LONGEST, NEEDS, mondayOf, putOn, takeOff, week, whoCan, type Put } from '$lib/server/rota';
import { decideSwap, swapsToDecide } from '$lib/server/rota-swaps';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role'), DAY = 86_400_000;
const day = (d: Date) => new Date(d.getTime() + 2 * 3_600_000).toISOString().slice(0, 10);
/** N66 (F238). Admins only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), start = mondayOf(url.searchParams.get('week')), at = (n: number) => day(new Date(start.getTime() + n * DAY));
  const base = { week: at(0), last: at(6), before: at(-7), after: at(7), today: day(new Date()), needs: NEEDS, longest: LONGEST, did: url.searchParams.get('did') };
  try { return { ...base, down: false, ...(await week(me, start)), who: await whoCan(), swaps: await swapsToDecide(me) }; } catch { return { ...base, down: true, shifts: [], gaps: { first: [], backup: [], moderator: [] }, who: [], swaps: [] }; }
};
const SAY: Record<Exclude<Put, 'ok'>, string> = { not_fit: 'That person can not do this duty now. Only professionals who are checked can be on call. Nothing changed.', bad_time: 'Pick a time that is not over, up to 60 days ahead. Nothing changed.', busy: 'That person has a shift at that time already. Nothing changed.' };
const DOWN = 'MCSA could not save that. Look at the list to see if it went through.';
const New = z.object({ who: z.string().min(1).max(60), duty: z.enum(DUTIES as [string, ...string[]]), day: z.string().regex(/^\d{4}-\d\d-\d\d$/), from: z.string().regex(/^([01]\d|2[0-3]):00$/), hours: z.coerce.number().int() });
export const actions: Actions = {
  put: async ({ locals, request }) => {
    const me = admin(locals), kept = Object.fromEntries([...(await request.formData())].map(([k, v]) => [k, String(v).slice(0, 80)])) as Record<string, string>, p = New.safeParse(kept);
    if (!p.success) return fail(400, { message: SAY.bad_time, kept });
    let r; try { r = await putOn(me, p.data.who, p.data.duty as (typeof DUTIES)[number], new Date(`${p.data.day}T${p.data.from}:00+02:00`), p.data.hours); } catch { return fail(503, { message: DOWN, kept }); }
    if (r !== 'ok') return fail(409, { message: SAY[r], kept });
    throw redirect(303, `/admin/rota?week=${p.data.day}&did=put`);
  },
  off: async ({ locals, request }) => {
    const me = admin(locals), p = z.object({ id: z.uuid(), week: z.string().regex(/^\d{4}-\d\d-\d\d$/) }).safeParse(Object.fromEntries(await request.formData())), kept = {} as Record<string, string>;
    let ok; try { ok = p.success && (await takeOff(me, p.data.id)); } catch { return fail(503, { message: DOWN, kept }); }
    if (!ok || !p.success) return fail(409, { message: 'That shift is over or was taken off already. Nothing changed.', kept });
    throw redirect(303, `/admin/rota?week=${p.data.week}&did=off`);
  },
  swap: async ({ locals, request }) => {
    const me = admin(locals), p = z.object({ id: z.uuid(), say: z.enum(['yes', 'no']), week: z.string().regex(/^\d{4}-\d\d-\d\d$/) }).safeParse(Object.fromEntries(await request.formData())), kept = {} as Record<string, string>;
    let r: Awaited<ReturnType<typeof decideSwap>> = 'gone'; try { if (p.success) r = await decideSwap(me, p.data.id, p.data.say === 'yes'); } catch { return fail(503, { message: DOWN, kept }); }
    if (r !== 'ok' || !p.success) return fail(409, { message: r === 'busy' ? 'The one who said he will take it has another shift then now, or can not do this duty any more. Say no, or take the other shift off first. Nothing changed.' : 'That swap is over already. Nothing changed.', kept });
    throw redirect(303, `/admin/rota?week=${p.data.week}&did=${p.data.say === 'yes' ? 'swapped' : 'not_swapped'}`);
  }
};
