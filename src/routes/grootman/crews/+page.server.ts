import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { crewsIGuide, setBackup, standsNow } from '$lib/server/crew-backup';
import { isGrootman } from '$lib/server/grootman-rules';
import { limited } from '$lib/server/ratelimit';

/** GM-15 Crews I guide (F201). His own crews only. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/crews');
  setHeaders({ 'cache-control': 'no-store' });
  const me = locals.session.accountId, [his, stands] = await Promise.all([isGrootman(me), standsNow(me)]);
  return { his, stands, crews: his ? await crewsIGuide(me) : [] };
};
const Act = z.object({ crew: z.string().max(20), on: z.enum(['yes', 'no']) });
const SAY = { not_found: 'You are not in that crew any more. Nothing changed.', not_grootman: "You can offer this while you walk with a man and are not on a break. Nothing changed.", taken: 'Another grootman is the backup for this crew already. Nothing changed.' };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, '/signin?next=/grootman/crews');
    const me = locals.session.accountId, p = Act.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: SAY.not_found });
    try {
      if (await limited(`crew-backup:${me}`, 20, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing changed. Try again in an hour.' });
      const r = await setBackup(me, p.data.crew, p.data.on === 'yes');
      if (!r.ok) return fail(409, { message: SAY[r.reason] });
    } catch { return fail(503, { message: 'MCSA could not save that. Look at the crew below to see if it went through.' }); }
    return { done: p.data.on === 'yes' ? 'You are the backup now. The crew can see it.' : 'You are not the backup any more.' };
  }
};
