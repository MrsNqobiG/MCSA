import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { decryptMonitor, releaseHold } from '$lib/server/decrypt-guard';

/**
 * L352 — AD-18 "Decryption monitor", for admins only (server-side, authz.ts; second factor first). Counts only: a
 * staff reference, how many help requests were read today, the last time, logged or held. Never a staff account id,
 * a ticket id, a reason or any content. A different admin releases a hold, with a typed reason (logged).
 */
// every form is checked at the edge (CLAUDE.md §4; type-ratchet counts handlers without a schema)
const Release = z.object({ holdId: z.string().uuid(), note: z.string().max(300) });

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { monitor: await decryptMonitor() };
};

export const actions: Actions = {
  release: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const parsed = Release.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'That hold was already released, or the form was not complete.' });
    const res = await releaseHold(me, parsed.data.holdId, parsed.data.note);
    if (res.ok) return { released: true };
    const message = { forbidden: 'Only an admin can release a hold.', reason_required: 'Type why you are releasing it (logged).', not_yourself: 'You cannot release a hold on your own account. Another admin must review it.', not_found: 'That hold was already released.' }[res.reason];
    return fail(res.reason === 'not_found' ? 404 : 400, { message });
  }
};
