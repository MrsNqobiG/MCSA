import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { limited } from '$lib/server/ratelimit';
import type { Actions, PageServerLoad } from './$types';
import { answerStudy, leaveStudy, studiesFor, type Mine, type No } from '$lib/server/studies';
import { myAnswers, type MyAnswer } from '$lib/server/study-questions';

/** ST-11 joining, ST-12 one interview, ST-13 leaving (F270). */
const signedIn = (locals: App.Locals, id: string) => { if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(`/privacy/research/${id}`)}`); return locals.session; };
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const me = signedIn(locals, params.id); let s: Mine | undefined;
  try { [s] = await studiesFor(me.accountId, params.id); } catch { return { s: null, mine: [] as MyAnswer[] }; } if (!s) throw error(404, 'This study is not open.');
  const mine: MyAnswer[] | null = s.said === 'yes' && s.questions.length ? await myAnswers(me.accountId, s.id).catch(() => null) : []; return { s, mine };
};
const NO: Partial<Record<No, string>> = { moved: 'This study changed or closed. Nothing was saved. Read it again first.', gone: 'This study is not open. Nothing was saved.', banned: 'You can’t take part for now, so nothing was saved.', staff: 'Studies are for men with an account of their own, not for staff. Nothing was saved.' };
const Answer = z.object({ session: z.union([z.uuid(), z.literal('')]).optional(), version: z.coerce.number().int(), say: z.enum(['yes', 'no']) }), Leave = z.object({ session: z.union([z.uuid(), z.literal('')]).optional() });
const DOWN = 'MCSA could not save that. You are not in until this page says so. Press it again in a moment: it counts once.';
export const actions: Actions = {
  answer: async ({ locals, params, request }) => {
    const me = signedIn(locals, params.id), p = Answer.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: NO.moved }); const { session, version, say } = p.data; let r;
    if (say === 'yes' && (await limited(`study-yes:${me.accountId}`, 20, 60 * 60 * 1000))) return fail(429, { message: 'That was a lot at once. Nothing was saved. Try again in an hour.' }); // his no is never refused
    try { r = await answerStudy(me, params.id, session || null, say === 'yes', version); } catch { return fail(503, { message: DOWN }); }
    if (!r.ok) return fail(409, { message: NO[r.reason] ?? NO.moved }); throw redirect(303, `/privacy/research?did=${say}`);
  },
  leave: async ({ locals, params, request }) => {
    const me = signedIn(locals, params.id), p = Leave.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: NO.moved }); let ok;
    try { ok = await leaveStudy(me, params.id, p.data.session || null); } catch { return fail(503, { message: 'MCSA could not save that. You are still in until this page says you have left. Press it again in a moment.' }); }
    if (!ok) return fail(409, { message: 'You are not in this one any more. Nothing changed.' }); throw redirect(303, '/privacy/research?did=left');
  }
};
