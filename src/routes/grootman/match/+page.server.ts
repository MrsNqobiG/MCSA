import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { answerMatch, myOffers } from '$lib/server/grootman-match';
import { pausedNow } from '$lib/server/grootman-pause';
import { limited } from '$lib/server/ratelimit';

/** GM-10 "Could you walk with him?" (F149). Only the men he himself was asked about. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/match');
  setHeaders({ 'cache-control': 'no-store' });
  if (await pausedNow(locals.session.accountId)) throw redirect(303, '/grootman'); // GM-33 (F160): that page says why nothing here opens
  return { offers: await myOffers(locals.session.accountId) };
};

export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, '/signin?next=/grootman/match');
    const me = locals.session.accountId, form = await request.formData();
    const p = z.object({ id: z.uuid(), say: z.enum(['yes', 'no']) }).safeParse({ id: form.get('id'), say: form.get('say') });
    if (!p.success) return fail(400, { said: '', message: 'That did not work. Nothing changed.' });
    if (await limited(`groot-match:${me}`, 30, 60 * 60 * 1000)) return fail(429, { said: '', message: 'That was a lot at once. Nothing changed. Try again in an hour.' });
    try {
      const r = await answerMatch({ grootman: me, matchId: p.data.id }, p.data.say === 'yes');
      if (r === 'gone') return fail(409, { said: '', message: 'That is no longer open. Here is where it stands now.' });
      return { said: { waiting: 'Thank you. Now it is up to him.', paired: 'You both said yes. He is one of your men now.', no: 'That is fine. He is told that it is not possible right now, not why.' }[r], message: '' };
    } catch { return fail(503, { said: '', message: 'MCSA could not save that. Nothing changed. Try again.' }); }
  }
};
