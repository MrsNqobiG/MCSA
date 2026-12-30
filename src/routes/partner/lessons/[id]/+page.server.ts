import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { limited } from '$lib/server/ratelimit';
import type { Actions, PageServerLoad } from './$types';
import { signedIn } from '$lib/server/partner-form';
import { MOST, dropLesson, lesson, saveLesson, takeBack, type Lesson } from '$lib/server/pro-lessons';
import { NO } from '$lib/lesson-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const him = (locals: App.Locals) => ({ accountId: signedIn(locals, '/partner'), role: 'partner' }), DOWN = 'MCSA could not save that. Copy your words, open the lesson again and see if it went through.';
/** CP-04 (F268): a partner writes his own lesson. Only his: the server asks whose it is each time. */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const me = him(locals), base = { most: MOST, did: url.searchParams.get('did') }; let l: Lesson | null;
  try { l = await lesson(me, params.id); } catch { return { ...base, l: null }; }
  if (!l) throw error(404, 'There is no lesson of yours here.'); return { ...base, l };
};
const text = z.string().max(20_000).catch(''); // the real limits are in check(), so the words come back
const Form = z.object({ version: z.coerce.number().int(), title: text, body: text, sources: text, goals: z.array(text).max(MOST.goals) });
export const actions: Actions = {
  save: async ({ locals, params, request }) => {
    const me = him(locals), f = await request.formData(), p = Form.safeParse({ ...Object.fromEntries(f), goals: f.getAll('goal') }); if (!p.success) return fail(400, { message: NO.moved });
    const { version, ...words } = p.data, kept = { ...words, sensitive: f.get('sensitive') === 'yes' }, sign = f.get('do') === 'sign'; let r;
    if (sign && f.get('signed') !== 'yes') return fail(400, { message: 'Tick the box to sign it. Nothing was saved yet.', kept });
    if (await limited(`partner-lesson:${me.accountId}`, 120, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved, and your words are still here. Try again in an hour.', kept });
    try { r = await saveLesson(me, params.id, version, kept, sign); } catch { return fail(503, { message: DOWN, kept }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], kept }); throw redirect(303, `/partner/lessons/${params.id}?did=${sign ? 'sent' : 'saved'}`);
  },
  back: async ({ locals, params }) => {
    const me = him(locals); let ok; try { ok = await takeBack(me, params.id); } catch { return fail(503, { message: DOWN }); }
    if (!ok) return fail(409, { message: NO.moved }); throw redirect(303, `/partner/lessons/${params.id}?did=back`);
  },
  drop: async ({ locals, params, request }) => {
    const me = him(locals); if ((await request.formData()).get('sure') !== 'yes') return fail(400, { message: 'Tick the box to delete it. Nothing was deleted.' }); let ok; try { ok = await dropLesson(me, params.id); } catch { return fail(503, { message: DOWN }); }
    if (!ok) return fail(409, { message: NO.moved }); throw redirect(303, '/partner?did=gone');
  }
};
