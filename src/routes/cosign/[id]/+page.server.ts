import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { answerAsk, confirmDone, openAsk, type Answer } from '$lib/server/plan-backers';
import { limited } from '$lib/server/ratelimit';

/** F12 · N117, a brother's view. openAsk finds only what was sent to HIM and is still his to answer; anything else is a 404. */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(`/cosign/${params.id}`)}`);
  setHeaders({ 'cache-control': 'no-store' });
  const ask = await openAsk(locals.session.accountId, params.id);
  if (!ask) throw error(404, 'This request is not here any more. He may have cancelled it.');
  return { ask };
};

const Tweak = z.object({ line: z.string().trim().min(1).max(300) });
async function answer(locals: App.Locals, id: string, a: Answer, said: string) {
  const line = a.as === 'tweak' ? a.line : ''; // given back with every "no", so his words are never lost
  if (!locals.session) throw redirect(303, '/signin');
  if (await limited(`cosign:${locals.session.accountId}`, 30, 10 * 60 * 1000)) return fail(429, { bad: true, line, message: 'That was a lot at once. Try again in a few minutes.' });
  try {
    const r = await answerAsk(locals.session.accountId, id, a);
    if (r.ok) return { bad: false, line: '', message: said };
    return fail(r.reason === 'not_found' ? 404 : 409, { bad: true, line, message: r.reason === 'not_found' ? 'This request is not here any more.' : 'You have already answered this one.' });
  } catch { return fail(503, { bad: true, line, message: 'MCSA could not save that. Try again.' }); }
}

export const actions: Actions = {
  confirm: async ({ locals, params }) => {
    if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(`/cosign/${params.id}`)}`); const me = locals.session.accountId;
    if (await limited(`cosign:${me}`, 30, 10 * 60 * 1000)) return fail(429, { bad: true, line: '', message: 'That was a lot at once. Try again in a few minutes.' });
    try { return (await confirmDone(me, params.id)) ? { bad: false, line: '', message: 'Confirmed. He can see it.' } : fail(409, { bad: true, line: '', message: 'This changed while you were looking. Here is how it stands now.' }); }
    catch { return fail(503, { bad: true, line: '', message: 'MCSA could not save that. Try again.' }); }
  },
  cosign: ({ locals, params }) => answer(locals, params.id, { as: 'cosigned' }, 'Co-signed. He will see it.'),
  pass: ({ locals, params }) => answer(locals, params.id, { as: 'declined' }, 'No problem. He will see that you pass this time.'),
  tweak: async ({ locals, params, request }) => {
    const t = Tweak.safeParse(Object.fromEntries(await request.formData()));
    if (!t.success) return fail(400, { bad: true, line: '', message: 'Write one line, up to 300 characters.' });
    return answer(locals, params.id, { as: 'tweak', line: t.data.line }, 'Sent. He decides whether to use it.');
  }
};
