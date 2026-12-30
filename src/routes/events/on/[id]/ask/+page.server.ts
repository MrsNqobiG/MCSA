import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { ask, askPage, takeBack } from '$lib/server/talk-questions';
import { limited } from '$lib/server/ratelimit';
import { NO } from '$lib/question-says';

/** BM-16 (F387): a question ahead of a live talk. Signed out he is asked to sign in; a talk without questions is not here. */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { state: 'signed_out' as const, talk: null };
  let talk; try { talk = await askPage(locals.session.accountId, params.id); } catch { return { state: 'error' as const, talk: null }; }
  if (!talk) throw error(404, 'This talk takes no questions.');
  return { state: 'ok' as const, talk };
};
const DOWN = 'MCSA could not save that. Try again: the same question arrives once.', OUT = 'You are signed out. Sign in, then send it again.';
const Ask = z.object({ words: z.string().max(2000).default(''), ref: z.uuid() });
export const actions: Actions = {
  send: async ({ locals, params, request }) => {
    const f = Object.fromEntries(await request.formData()), words = String(f.words ?? '').slice(0, 2000);
    if (!locals.session) return fail(401, { words, message: OUT });
    const p = Ask.safeParse(f); if (!p.success) return fail(400, { words, message: 'That did not work. Open this page again. Nothing was sent.' });
    if (await limited(`talk-question:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { words, message: 'That was a lot at once. Nothing was sent. Try again in an hour.' });
    let r; try { r = await ask(locals.session.accountId, params.id, p.data.words, p.data.ref); } catch { return fail(503, { words, message: DOWN }); }
    if (!r.ok) return fail(r.reason === 'closed' ? 409 : 400, { words, message: `${NO[r.reason]} Nothing was sent.` });
    return { done: 'sent' as const };
  },
  back: async ({ locals, params, request }) => {
    if (!locals.session) return fail(401, { message: OUT });
    const id = String((await request.formData()).get('id') ?? '');
    try { await takeBack(locals.session.accountId, params.id, id); } catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
    if (request.headers.get('x-sveltekit-action')) return { done: 'back' as const };
    throw redirect(303, `/events/on/${params.id}/ask`);
  }
};
