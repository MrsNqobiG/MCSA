import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { askTalk, talkAsked } from '$lib/server/grootman-support';
import { isGrootman } from '$lib/server/grootman-rules';
import { limited } from '$lib/server/ratelimit';

/** GM-26 (F241). His own only. It opens while he is on a break or his role is paused too. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/heavy');
  setHeaders({ 'cache-control': 'no-store' });
  const me = locals.session.accountId, [his, asked] = await Promise.all([isGrootman(me), talkAsked(me)]);
  return { his, asked, ref: crypto.randomUUID() };
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, '/signin?next=/grootman/heavy');
    const me = locals.session.accountId, ref = z.uuid().safeParse((await request.formData()).get('ref'));
    if (!ref.success) return fail(400, { message: 'That did not go. Open this page again and try once more.' });
    if (await limited(`groot-heavy:${me}`, 10, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was sent. Try again in an hour, or open the help options now.' });
    let r; try { r = await askTalk(me, ref.data); } catch { return fail(503, { message: 'MCSA could not send that. Try again, or open the help options now.' }); }
    if (r === 'too_many') return fail(409, { message: 'Five of your messages wait for an answer already, so this one was not sent. The team answers those first.' });
    if (r === 'not_grootman') return fail(409, { message: 'This is for a man who walks with others as their grootman. Nothing was sent.' });
    throw redirect(303, '/grootman/heavy');
  }
};
