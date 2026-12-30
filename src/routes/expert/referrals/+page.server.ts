import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { colleagues } from '$lib/server/expert-handover';
import { askToPassOn, canPassOn, closePassOn, passedToMe, sentOn, SHOWN } from '$lib/server/referrals';
import { recordStaffRead } from '$lib/server/staff-read';

// plain page: the app's own code is not loaded here
export const csr = false;
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');

/** PR-33, PR-34 (F222). Every man whose name is on it has the read in his own log. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals);
  try {
    const [canAll, names, sentAll, gotAll] = await Promise.all([canPassOn(me.accountId), colleagues(me.accountId), sentOn(me.accountId), passedToMe(me.accountId)]);
    const [can, sent, got] = [canAll.slice(0, SHOWN), sentAll.slice(0, SHOWN), gotAll.slice(0, SHOWN)]; // F489: he is told when there are others
    await recordStaffRead(me, [...can, ...sent, ...got].map((x) => x.memberId), 'booking');
    const bare = <T extends { memberId: string }>(l: T[]) => l.map(({ memberId: _m, ...x }) => x);
    return { down: false, names, can: bare(can), sent: bare(sent), got: bare(got), more: { can: canAll.length > SHOWN, sent: sentAll.length > SHOWN, got: gotAll.length > SHOWN } };
  } catch { return { down: true, names: [], can: [], sent: [], got: [], more: { can: false, sent: false, got: false } }; }
};
const Ask = z.object({ session: z.uuid(), colleague: z.string().trim().min(1).max(60) }), Id = z.uuid();
const WHY = {
  not_yours: 'Not sent: that session is not confirmed any more.',
  colleague: "Not sent: men can't book that colleague right now. Pick another.",
  already: 'Not sent: he was already asked about this session.'
};
const DOWN = 'MCSA didn\'t answer. Look at the list below before you try again.';
export const actions: Actions = {
  ask: async ({ locals, request }) => {
    const me = expert(locals), f = await request.formData(), p = Ask.safeParse({ session: f.get('session') ?? '', colleague: f.get('colleague') ?? '' });
    if (!p.success) return fail(400, { ok: false, message: 'Not sent: pick a man and a colleague.' });
    let r; try { r = await askToPassOn(me.accountId, p.data.session, p.data.colleague); } catch { return fail(503, { ok: false, message: DOWN }); }
    return r === 'ok' ? { ok: true, message: 'He is asked. Your colleague is told only if he says yes.' } : fail(409, { ok: false, message: WHY[r] });
  },
  close: async ({ locals, request }) => {
    const me = expert(locals), id = Id.safeParse((await request.formData()).get('id'));
    if (!id.success) return fail(400, { ok: false, message: 'Nothing changed. Open this page again.' });
    try { return (await closePassOn(me.accountId, id.data)) ? { ok: true, message: 'Closed.' } : fail(409, { ok: false, message: 'Nothing changed: it was already closed, or he said no.' }); } catch { return fail(503, { ok: false, message: DOWN }); }
  }
};
