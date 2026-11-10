import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { decryptMonitor, releaseHold } from '$lib/server/decrypt-guard';

/**
 * L352 — AD-18 "Decryption monitor", for admins only (server-side, authz.ts; second factor first). Counts only: a
 * staff reference, how many help requests were read today, the last time, logged or held. Never a staff account id,
 * a ticket id, a reason or any content. A different admin releases a hold, with a typed reason (logged).
 */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { monitor: await decryptMonitor() };
};

export const actions: Actions = {
  release: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const form = await request.formData();
    const res = await releaseHold(me, String(form.get('holdId') ?? ''), String(form.get('note') ?? ''));
    if (res.ok) return { released: true };
    const message = { forbidden: 'Only an admin can release a hold.', reason_required: 'Type why you are releasing it (logged).', not_yourself: 'You cannot release a hold on your own account. Another admin must review it.', not_found: 'That hold was already released.' }[res.reason];
    return fail(res.reason === 'not_found' ? 404 : 400, { message });
  }
};
