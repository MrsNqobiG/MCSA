import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { REASON_MOST } from '$lib/server/approvals';
import { PARTS } from '$lib/server/staff-training';
import { courseDone, LINK_DAYS, invites, makeInvite, takeBackInvite } from '$lib/server/staff-invites';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');

/** MD-26 (F219). Admins only. A link is shown once, in the answer to the press that made it: it is not kept anywhere it could be read again. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), base = { most: REASON_MOST, days: LINK_DAYS, parts: PARTS.length, back: url.searchParams.has('back') };
  try { return { ...base, list: await invites(me) }; } catch { return { ...base, list: null }; }
};
const SAY = { forbidden: 'You are not an admin any more, so nothing was made.', bad_reason: `Write why first, up to ${REASON_MOST} letters. No link was made.`, too_many: 'Too many links are open. Take one back first. No link was made.' };
export const actions: Actions = {
  make: async ({ locals, request, url }) => {
    const me = admin(locals), reason = String((await request.formData()).get('reason') ?? '').slice(0, 400);
    let r; try { r = await makeInvite(me, reason); } catch { return fail(503, { reason, message: 'MCSA could not save that. If a new link is in the list below, take it back and make another.' }); }
    return r.ok ? { link: `${url.origin}/staff/join/${r.code}` } : fail(r.reason === 'forbidden' ? 403 : 400, { reason, message: SAY[r.reason] });
  },
  /** L973: he did the course outside the app. The admin saw the proof; no paper is kept here. */
  course: async ({ locals, request }) => {
    const me = admin(locals), id = z.uuid().safeParse((await request.formData()).get('id'));
    let ok = false; try { ok = id.success && (await courseDone(me, id.data)); } catch { return fail(503, { reason: '', message: 'MCSA could not save that. Try again in a moment.' }); }
    if (!ok) return fail(409, { reason: '', message: 'That could not be written down for this person. Nothing changed.' });
    throw redirect(303, '/admin/invites');
  },
  back: async ({ locals, request }) => {
    const me = admin(locals), id = z.uuid().safeParse((await request.formData()).get('id'));
    let ok = false; try { ok = id.success && (await takeBackInvite(me, id.data)); } catch { return fail(503, { reason: '', message: 'MCSA could not save that. Look at the list below to see if the link is closed.' }); }
    if (!ok) return fail(409, { reason: '', message: 'That link is closed already. Nothing changed.' });
    throw redirect(303, '/admin/invites?back');
  }
};
