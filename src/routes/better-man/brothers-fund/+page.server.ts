import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { notKnown, NOT_SENT } from '$lib/server/authz';
import type { Actions, PageServerLoad } from './$types';
import { askFund, fundHasMoney, myFund, takeBackFund, whoCanIName } from '$lib/server/brothers-fund';
import { limited } from '$lib/server/ratelimit';

/** F15 · BM-45 and BM-46. Members only. A failed read is said as such, never shown as "no requests". */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const none = { hasMoney: false, asks: [], named: [], brothers: [] as string[] };
  if (notKnown(locals)) return { state: 'failed' as const, ...none };
  if (!locals.session) return { state: 'signed_out' as const, ...none };
  if (locals.session.role !== 'member') return { state: 'staff' as const, ...none };
  const me = locals.session.accountId;
  try {
    const [hasMoney, mine, brothers] = await Promise.all([fundHasMoney(), myFund(me), whoCanIName(me)]);
    return { state: 'ok' as const, hasMoney, ...mine, brothers };
  } catch { return { state: 'failed' as const, ...none }; }
};

const Ask = z.object({ what: z.enum(['ticket', 'course']), note: z.string().max(300), brother: z.string().min(1).max(64).optional() });
const Id = z.object({ id: z.uuid() });
const NO = {
  empty_fund: "There's no money in the fund right now. Nothing was sent.",
  not_allowed: "You can't name him here. Pick a brother from the list. Nothing was sent.",
  already_asked: 'You already have one of these waiting. Nothing new was sent.',
  too_many: 'You already have three brothers waiting. Nothing was sent.'
};
async function member(locals: App.Locals) {
  if (notKnown(locals)) return fail(503, { bad: true, message: NOT_SENT });
  if (!locals.session) throw redirect(303, '/signin?next=%2Fbetter-man%2Fbrothers-fund');
  if (locals.session.role !== 'member') return fail(403, { bad: true, message: 'The fund is for members.' });
  if (await limited(`fund:${locals.session.accountId}`, 20, 10 * 60 * 1000)) return fail(429, { bad: true, message: 'That was a lot at once. Try again in a few minutes. Nothing was sent.' });
  return locals.session.accountId;
}
export const actions: Actions = {
  ask: async ({ locals, request }) => {
    const form = Object.fromEntries(await request.formData());
    // a form sent without JavaScript writes each line break as two characters
    const note = String(form.note ?? '').replace(/\r\n/g, '\n').slice(0, 300), kept = { bad: true, note, forBrother: 'brother' in form };
    const me = await member(locals);
    if (typeof me !== 'string') return fail(me.status, { ...kept, ...me.data });
    const p = Ask.safeParse({ ...form, note });
    if (!p.success) return fail(400, { ...kept, message: 'brother' in form && !form.brother ? 'Pick a brother first. Nothing was sent.' : 'Pick a ticket or a course. Nothing was sent.' });
    try {
      const r = await askFund(me, p.data);
      return r.ok ? { bad: false, message: 'Sent. Only staff can see it.' } : fail(409, { ...kept, message: NO[r.reason] });
    } catch { return fail(503, { ...kept, message: 'MCSA could not save that. Try again.' }); }
  },
  takeBack: async ({ locals, request }) => {
    if (notKnown(locals)) return fail(503, { bad: true, message: 'MCSA could not do that. The request is still there. Try again.' });
    const me = await member(locals);
    if (typeof me !== 'string') return me;
    const p = Id.safeParse(Object.fromEntries(await request.formData()));
    try {
      if (!p.success || !(await takeBackFund(me, p.data.id))) return fail(404, { bad: true, message: 'Staff have already decided, or it is already gone.' });
      return { bad: false, message: 'Taken back. The request is deleted.' };
    } catch { return fail(503, { bad: true, message: 'MCSA could not do that. The request is still there. Try again.' }); }
  }
};
