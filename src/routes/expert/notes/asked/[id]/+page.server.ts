import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { NOTE_CLOSED } from '$lib/note-words';
import { answerFix, askDoor, giveNotes, MOST, openFix } from '$lib/server/session-notes';

export const csr = false;
/** PR-29 and PR-30 (F352): a man asked for his notes, or says one is wrong. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role'), GONE = 'That was already answered.', UNSURE = 'MCSA didn\'t answer, so we can\'t say if that went through. Your words are still below. Open your session notes to see before you try again.';
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), done = url.searchParams.has('done');
  if (done) return { done, down: false, ask: null, most: MOST.part };
  let a; try { a = await askDoor(me.accountId, params.id); } catch { return { done, down: true, ask: null, most: MOST.part }; }
  if (!a) throw error(404, 'There is nothing to answer here. It may be answered already.');
  const { man: _m, ...ask } = a; return { done, down: false, ask, most: MOST.part };
};
const Fix = z.object({ how: z.enum(['amended', 'kept']) });
export const actions: Actions = {
  give: async ({ locals, params }) => {
    const me = expert(locals); let r; try { r = await giveNotes(me.accountId, params.id); } catch { return fail(503, { message: UNSURE }); }
    if (!r.ok) return fail(409, { message: GONE }); throw redirect(303, '?done');
  },
  open: async ({ locals, params }) => {
    const me = expert(locals); try { const r = await openFix(me.accountId, params.id); return r.ok ? { said: r.said, note: r.note } : fail(r.reason === 'none' ? 404 : 423, { message: NOTE_CLOSED[r.reason] }); } catch { return fail(503, { message: NOTE_CLOSED.try_later }); }
  },
  answer: async ({ locals, params, request }) => {
    const me = expert(locals), f = await request.formData(), words = String(f.get('words') ?? ''), p = Fix.safeParse({ how: f.get('how') }); if (!p.success) return fail(400, { message: 'Pick what you do. Nothing was sent.', words });
    let r; try { r = await answerFix(me.accountId, params.id, p.data.how, words); } catch { return fail(503, { message: UNSURE, words }); }
    if (!r.ok) return fail(400, { message: r.reason === 'empty' ? 'Write a line first. He reads it.' : r.reason === 'too_long' ? 'That is too long. Nothing was sent.' : GONE, words }); throw redirect(303, '?done');
  }
};
