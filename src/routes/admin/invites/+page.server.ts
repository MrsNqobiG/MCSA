import { randomUUID } from 'node:crypto';
import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { cancelInvites, inviteBatches, makeInvites } from '$lib/server/invites';

/** ON-31, the staff side: make codes for a group, see how many are left, take back the unused ones. Admins only. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { batches: await inviteBatches(), ref: randomUUID() };
};

const Make = z.object({ ref: z.uuid(), label: z.string().trim().min(1).max(60), count: z.coerce.number().int().min(1).max(100) });
export const actions: Actions = {
  make: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const p = Make.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'Name the group, and ask for 1 to 100 codes. Nothing was made.' });
    const codes = await makeInvites(me.accountId, p.data.ref, p.data.label, p.data.count);
    if (!codes) return fail(409, { message: "Those codes were made already, and they can't be shown again. If you don't have them, take them back below and make new ones." });
    return { message: `${codes.length} ${codes.length === 1 ? 'code' : 'codes'} made for ${p.data.label}.`, codes };
  },
  cancel: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const p = z.object({ batch: z.uuid() }).safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'That did not work. Nothing changed.' });
    const n = await cancelInvites(me.accountId, p.data.batch);
    return { message: n ? `${n} unused ${n === 1 ? 'code' : 'codes'} taken back. ${n === 1 ? 'It no longer works.' : 'They no longer work.'}` : 'None were left to take back.' };
  }
};
