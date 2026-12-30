import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import cfg from '../../../../../config/supervision.v0.json';
import { LEAST, MOST, allInHand, cap, setCap } from '$lib/server/case-cap';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { HOW_MOST, WHY_MOST, flagged, letGo, offerTime, readFlagged, supervises, supportDone, supportList, times } from '$lib/server/supervision';

// plain page: the app's own code is not loaded here
export const csr = false;
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
/** N48 (F267), the clinical lead's side. Every other professional sees one line and no data. The words come only as the answer to a form, never on a load. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), base = { did: url.searchParams.get('did'), topics: cfg.topics as Record<string, string>, most: WHY_MOST, howMost: HOW_MOST, capLeast: LEAST, capMost: MOST };
  try {
    if (!(await supervises(me.accountId))) return { ...base, down: false, lead: false, flagged: [], times: [], support: [], cap: null, hands: [] };
    return { ...base, down: false, lead: true, flagged: await flagged(me), times: await times(me), support: await supportList(me), cap: await cap(), hands: await allInHand(me) };
  } catch { return { ...base, down: true, lead: false, flagged: [], times: [], support: [], cap: null, hands: [] }; }
};
const DOWN = 'MCSA could not do that. Open this page again in a moment.', GONE = 'That can’t be done any more: it changed since you opened this page.';
const NO: Record<string, string> = {
  reason_required: 'Write why first. It is logged.', not_open: 'You can’t open this one any more. The flag was taken off, the professional does not hold it now, or the man stopped the messages.',
  held: 'Your reading is held for review by an admin.', lockdown: 'Reading is paused for every staff account (a security lockdown).', paused: 'You have opened many in a short time. Try again later.', try_later: 'MCSA could not log the reading, so nothing was opened. Try again in a moment.'
};
const SAY = { forbidden: GONE, past: 'That time has passed. Pick a later one.', number: 'Leave out phone numbers, addresses and links. Send those yourself.', twice: 'You have a time then already.' };
const Id = z.object({ id: z.uuid() }), Open = Id.extend({ why: z.string().max(400).default('') });
const Time = z.object({ from: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/).transform((s) => new Date(`${s}:00+02:00`)).refine((d) => !Number.isNaN(d.getTime())), minutes: z.coerce.number().int().min(15).max(180), how: z.string().trim().min(1).max(HOW_MOST) });
const back = (did: string) => redirect(303, `/expert/supervision/lead?did=${did}`);
export const actions: Actions = {
  open: async ({ locals, request }) => {
    const me = expert(locals), p = Open.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: GONE });
    let r; try { r = await readFlagged(me, p.data.id, p.data.why); } catch { return fail(503, { message: DOWN }); }
    return r.ok ? { opened: p.data.id, messages: r.messages } : fail(r.reason === 'reason_required' ? 400 : 403, { message: NO[r.reason] });
  },
  time: async ({ locals, request }) => {
    const me = expert(locals), f = Object.fromEntries(await request.formData()), typed = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, String(v).slice(0, 200)])) as Record<string, string>, p = Time.safeParse(f);
    if (!p.success) return fail(400, { typed, message: 'Give the day and time, 15 to 180 minutes, and how you meet. Nothing was saved.' });
    let r; try { r = await offerTime(me, p.data.from, p.data.minutes, p.data.how); } catch { return fail(503, { typed, message: DOWN }); }
    if (r !== 'ok') return fail(400, { typed, message: `${SAY[r]} Nothing was saved.` }); throw back('time');
  },
  cap: async ({ locals, request }) => {
    const me = expert(locals), p = z.object({ most: z.coerce.number().int().min(LEAST).max(MOST) }).safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: `Give a whole number from ${LEAST} to ${MOST}. Nothing was saved.` });
    let r; try { r = await setCap(me, p.data.most); } catch { return fail(503, { message: DOWN }); } if (r !== 'ok') return fail(403, { message: GONE }); throw back('cap');
  },
  off: async ({ locals, request }) => { const me = expert(locals), p = Id.safeParse(Object.fromEntries(await request.formData())); let ok = false; try { ok = p.success && (await letGo(me, p.data.id)); } catch { return fail(503, { message: DOWN }); } if (!ok) return fail(409, { message: GONE }); throw back('off'); },
  spoken: async ({ locals, request }) => { const me = expert(locals), p = Id.safeParse(Object.fromEntries(await request.formData())); let ok = false; try { ok = p.success && (await supportDone(me, p.data.id)); } catch { return fail(503, { message: DOWN }); } if (!ok) return fail(409, { message: GONE }); throw back('spoken'); }
};
