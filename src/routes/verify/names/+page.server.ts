import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { auditEvent } from '$lib/server/audit';
import { decideName, namesToCheck, namesWaiting } from '$lib/server/pro-name';

export const csr = false;

/** N49 (F346): a person compares a professional's name with his papers before men see it. Every opening is logged, with who was on the list. */
const STAFF = ['moderator', 'admin'] as const;
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, STAFF, 'verification staff role');
  try {
    const [items, all] = await Promise.all([namesToCheck(), namesWaiting()]);
    if (items.length) await auditEvent(me.accountId, 'verify.names_viewed', { count: items.length });
    return { down: false, items, more: Math.max(0, all - items.length) };
  } catch { return { down: true, items: [], more: 0 }; }
};
const Answer = z.object({ id: z.string().uuid(), seen: z.string().min(1).max(60), toHim: z.string().max(2000).catch(''), answer: z.enum(['yes', 'no']) });
const WHY = {
  forbidden: 'Only verification staff can answer this.', words: 'Write what does not match, up to 300 letters. The professional reads it. Nothing was decided.',
  gone: 'This changed after you opened the page, or somebody answered it already. Nothing was decided. Look again below.',
  number: 'The registration number could not be opened now, so nothing was shown to men. Try again in a few minutes.'
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = requireStaff(locals, STAFF, 'verification staff role'), p = Answer.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'That did not come through. Nothing was decided. Try again.' });
    try {
      const r = await decideName(me, p.data.id, p.data.seen, p.data.answer === 'yes', p.data.toHim);
      return r.ok ? { saved: true, message: p.data.answer === 'yes' ? 'Men see this name within a minute.' : 'Sent back with your words.' } : fail(400, { message: WHY[r.reason] });
    } catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
  }
};
