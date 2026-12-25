import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { LOOK_MOST, askLook, myRoleEnded } from '$lib/server/role-removal';

// plain page: the app's own code is not loaded here
export const csr = false;

/** PR-47, MD-25 (F183, F189). For the man whose role was taken away: he has no staff role now, so any signed-in man may open it and reads only his own. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) throw error(401, 'Sign in first.');
  try { return { most: LOOK_MOST, sent: url.searchParams.has('sent'), down: false, ended: await myRoleEnded(locals.session.accountId) }; } catch { return { most: LOOK_MOST, sent: false, down: true, ended: [] }; }
};
const Ask = z.object({ id: z.uuid(), words: z.string().trim().min(1).max(LOOK_MOST) });
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    const f = Object.fromEntries(await request.formData()), kept = String(f.words ?? '').replace(/\r\n/g, '\n').slice(0, LOOK_MOST), p = Ask.safeParse({ id: f.id, words: kept });
    if (!p.success) return fail(400, { kept, message: 'Write what you want them to know first. Nothing was sent.' });
    let ok; try { ok = await askLook(locals.session.accountId, p.data.id, p.data.words); } catch { return fail(503, { kept, message: 'MCSA could not send that. Your words are still here. Try again.' }); }
    if (!ok) return fail(409, { kept, message: 'You have asked for this already. You can ask once.' });
    throw redirect(303, '/staff/ended?sent');
  }
};
