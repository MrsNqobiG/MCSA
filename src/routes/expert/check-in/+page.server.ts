import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { answerHow, MOST, myCheckIns } from '$lib/server/quality-checkin';

export const csr = false;
/** F358 (PR-44): what the team asked him, his own only. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals); try { return { most: MOST.answer, list: await myCheckIns(me.accountId) }; } catch { return { most: MOST.answer, list: null }; }
};
const Form = z.object({ id: z.uuid(), words: z.string().max(5000) });
const WHY = { words: `Write 1 to ${MOST.answer} letters. Nothing was sent.`, gone: 'This question is not there any more. Nothing was sent.', answered: 'You already answered this one. Nothing new was sent.' };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = expert(locals), f = await request.formData(), id = String(f.get('id') ?? ''), words = String(f.get('words') ?? '').replace(/\r\n/g, '\n'), p = Form.safeParse({ id, words }); if (!p.success) return fail(400, { id, words, message: WHY.words });
    let r; try { r = await answerHow(me, p.data.id, p.data.words); } catch { return fail(503, { id, words, message: 'MCSA didn\'t answer in time. Your words are still below. Send them again: they count once.' }); }
    return r.ok ? { sent: true } : fail(400, { id, words, message: WHY[r.reason] });
  }
};
