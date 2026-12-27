import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { expertCalendar, type DeskBooking } from '$lib/server/bookings';
import { colleagues, handOver } from '$lib/server/expert-handover';
import { passedToMe, toWrite } from '$lib/server/handover-note';
import { recordStaffRead } from '$lib/server/staff-read';

// plain page: the app's own code is not loaded here
export const csr = false;
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');

/** PR-46 (F182, F357), sessions, and the notes that go with them. His own; every man on it has the read in his own log. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals);
  try {
    const [c, names, called, passed] = await Promise.all([expertCalendar(me.accountId, null), colleagues(me.accountId), toWrite(me.accountId), passedToMe(me.accountId)]), all = [...c.requests, ...c.upcoming];
    await recordStaffRead(me, [...all.map((b) => b.memberId), ...called.map((x) => x.manId), ...passed.map((x) => x.ref)], 'booking');
    return { down: false, names, called: called.map(({ booking, man, colleague, state }) => ({ booking, man, colleague, state })), passed: passed.map(({ id, man, from, at }) => ({ id, man, from, at })), sessions: all.map((b: DeskBooking) => ({ id: b.id, man: b.memberHandle, mode: b.mode, day: b.day, time: b.time, at: b.startsAt?.toISOString() ?? null, confirmed: b.status === 'confirmed' })) };
  } catch { return { down: true, names: [], called: [], passed: [], sessions: [] }; }
};
const Form = z.object({ colleague: z.string().trim().max(60), picks: z.array(z.string().max(80).transform((v) => { const [id, at = ''] = v.split('|'); return { id, at: at || null }; }).pipe(z.object({ id: z.uuid(), at: z.iso.datetime().nullable() }))).max(200) });
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = expert(locals), f = await request.formData(), p = Form.safeParse({ colleague: f.get('colleague') ?? '', picks: f.getAll('pick') });
    if (!p.success) return fail(400, { ok: false, message: 'That did not work. Nobody was told. Open this page again.' });
    if (!p.data.picks.length) return fail(400, { ok: false, message: 'Tick at least one session. Nobody was told.' });
    let r; try { r = await handOver(me.accountId, p.data.picks, p.data.colleague || null); } catch { return fail(503, { ok: false, message: 'MCSA stopped part of the way. The sessions still listed below were not called off. Try those again.' }); }
    if (!r) return fail(409, { ok: false, message: 'Men can\'t book that colleague right now. Nobody was told. Pick another, or nobody.' });
    const told = r.told ? `${r.told === 1 ? '1 man is' : `${r.told} men are`} told.` : '';
    if (r.missed) return fail(409, { ok: false, message: `${told} ${r.missed === 1 ? '1 session was' : `${r.missed} sessions were`} left as before: the man changed it, or it has started.`.trim() });
    return { ok: true, message: told };
  }
};
