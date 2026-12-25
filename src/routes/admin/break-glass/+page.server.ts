import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { REVIEW_HOURS, lookedAt, lookedAtBefore, toLookAt } from '$lib/server/break-glass';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');

/** AD-04 (F192). Admins only; who may look at what is checked in break-glass.ts and by the database. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), base = { hours: REVIEW_HOURS, did: url.searchParams.has('did') };
  try { return { ...base, down: false, open: await toLookAt(me), before: await lookedAtBefore(me) }; } catch { return { ...base, down: true, open: [], before: [] }; }
};
const Look = z.object({ key: z.string().regex(/^(distress_queue|lockdown):[0-9a-f]{6}$/), upto: z.string().regex(/^\d{1,18}$/), note: z.string().trim().min(1).max(300) });
const SAY = {
  forbidden: 'You are not an admin any more, so nothing changed.', bad_note: 'Write what you found first. Nothing was saved.', own: 'You can\'t look at your own. A different admin must.',
  gone: 'Another admin has looked at this already. Nothing was saved twice.'
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = admin(locals), f = await request.formData(), kept = { key: String(f.get('key') ?? '').slice(0, 40), note: String(f.get('note') ?? '').slice(0, 300) }, p = Look.safeParse({ ...kept, upto: f.get('upto') });
    if (!p.success) return fail(400, { kept, message: SAY.bad_note });
    let r; try { r = await lookedAt(me, p.data.key, p.data.upto, p.data.note); } catch { return fail(503, { kept, message: 'MCSA could not save that. Look at the list below to see if it went through.' }); }
    if (!r.ok) return fail(409, { kept, message: SAY[r.reason] });
    throw redirect(303, '/admin/break-glass?did=1');
  }
};
