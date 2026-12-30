import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { z } from 'zod';
import { addNewerPaper, MAX_CREDENTIAL_BYTES } from '$lib/server/experts';
import { limited } from '$lib/server/ratelimit';
import { myRecheck, RECHECK_MONTHS } from '$lib/server/staff-access';

export const csr = false;
/** PR-05 (F253): a professional's own registration check. His own only. F347: he can add a newer paper; an admin then looks again. Nothing here changes what was found. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  try { return { months: RECHECK_MONTHS, down: false, c: await myRecheck(me.accountId) }; } catch { return { months: RECHECK_MONTHS, down: true, c: null }; }
};
const Paper = z.instanceof(File).refine((f) => f.size > 0 && f.size <= MAX_CREDENTIAL_BYTES);
const WHY: Record<string, string> = { bad_type: 'That file is not a PDF, JPG or PNG. Nothing was saved.', bad_size: 'Pick a file of at most 5 MB. Nothing was saved.', not_verified: 'You can do this once a person has checked you. Nothing was saved.' };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    if (await limited(`expert-cred:${me.accountId}`, 12, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved. Try again in an hour.' });
    const p = Paper.safeParse((await request.formData().catch(() => null))?.get('file'));
    if (!p.success) return fail(400, { message: WHY.bad_size });
    try {
      const r = await addNewerPaper(me.accountId, p.data.name, Buffer.from(await p.data.arrayBuffer()));
      return r.ok ? { saved: true, message: 'Your paper is in. An admin looks at it with your next check.' } : fail(400, { message: WHY[r.reason] ?? WHY.not_verified });
    } catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
  }
};
