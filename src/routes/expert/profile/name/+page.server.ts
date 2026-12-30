import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { z } from 'zod';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { askName, COUNCILS, myName, sayMan, takeNameBack } from '$lib/server/pro-name';
import { limited } from '$lib/server/ratelimit';

export const csr = false;

/** N49 (F346): his own name, council and number for men to see, and if men may find him as a man. Only his own. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), base = { handle: me.handle, councils: COUNCILS };
  try { return { ...base, down: false, now: await myName(me.accountId) }; } catch { return { ...base, down: true, now: null }; }
};
const Ask = z.object({ name: z.string().max(400).catch(''), council: z.string().max(20).catch(''), yes: z.string().max(5).nullable().catch(null) });
const WHY = {
  name: 'Write your name as it is on the council’s list: letters only, up to 80. Nothing was saved.',
  council: 'Pick your council. Nothing was saved.',
  no_number: 'We have no registration number from you, so a person can’t check this. Write to the team. Nothing was saved.',
  not_verified: 'You can do this once a person has checked you. Nothing was saved.'
};
const DOWN = 'MCSA could not save that. Nothing changed. Try again.';
export const actions: Actions = {
  ask: async ({ locals, request }) => {
    const me = expert(locals), f = await request.formData(), p = Ask.parse({ name: f.get('name'), council: f.get('council'), yes: f.get('yes') }), kept = { name: p.name.slice(0, 200), council: p.council };
    if (!p.yes) return fail(400, { message: 'Tick that men may see it. Nothing was saved.', kept });
    if (await limited(`expert-name:${me.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved. Try again in an hour.', kept });
    try { const r = await askName(me.accountId, p.name, p.council); return r.ok ? { saved: true, message: 'Saved.' } : fail(400, { message: WHY[r.reason], kept }); } catch { return fail(503, { message: DOWN, kept }); }
  },
  off: async ({ locals }) => {
    const me = expert(locals);
    try { return { saved: true, message: (await takeNameBack(me.accountId)) ? 'Taken back. Men see your handle again within a minute.' : 'Nothing was shown, so nothing changed.' }; } catch { return fail(503, { message: DOWN }); }
  },
  man: async ({ locals, request }) => {
    const me = expert(locals), on = (await request.formData()).get('man') === 'yes';
    try { return (await sayMan(me.accountId, on)) ? { saved: true, message: 'Saved. It counts within a minute.' } : fail(400, { message: WHY.not_verified }); } catch { return fail(503, { message: DOWN }); }
  }
};
