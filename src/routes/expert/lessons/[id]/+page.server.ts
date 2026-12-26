import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { MOST, dropLesson, lesson, look, saveLesson, takeBack, type Lesson } from '$lib/server/pro-lessons';
import { NO } from '$lib/lesson-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role'), DOWN = 'MCSA could not save that. Copy your words, open the lesson again and see if it went through.';
/** N120 (his own) and PR-37 (another man's, while it waits). F245. */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), base = { most: MOST, did: url.searchParams.get('did') }; let l: Lesson | null;
  try { l = await lesson(me, params.id); } catch { return { ...base, down: true, l: null }; }
  if (!l) throw error(404, 'This lesson is not waiting for you. Its author may have taken it back.'); return { ...base, down: false, l };
};
const text = z.string().max(20_000).catch(''); // the real limits are in check(), so his words come back to him
const Form = z.object({ version: z.coerce.number().int(), title: text, body: text, sources: text, goals: z.array(text).max(MOST.goals) });
const Look = z.object({ version: z.coerce.number().int(), note: z.string().max(5000).catch(''), do: z.enum(['yes', 'back']), numbers: z.literal('yes').optional(), sensitive: z.literal('yes').optional() });
export const actions: Actions = {
  save: async ({ locals, params, request }) => {
    const me = expert(locals), f = await request.formData(), p = Form.safeParse({ ...Object.fromEntries(f), goals: f.getAll('goal') }); if (!p.success) return fail(400, { message: NO.moved });
    const kept = { title: p.data.title, body: p.data.body, sources: p.data.sources, goals: p.data.goals, sensitive: f.get('sensitive') === 'yes' }, sign = f.get('do') === 'sign'; let r;
    if (sign && f.get('signed') !== 'yes') return fail(400, { message: 'Tick the box to sign it. Nothing was saved yet.', kept });
    try { r = await saveLesson(me, params.id, p.data.version, kept, sign); } catch { return fail(503, { message: DOWN, kept }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], kept }); throw redirect(303, `/expert/lessons/${params.id}?did=${sign ? 'sent' : 'saved'}`);
  },
  back: async ({ locals, params }) => {
    const me = expert(locals); let ok; try { ok = await takeBack(me, params.id); } catch { return fail(503, { message: DOWN }); }
    if (!ok) return fail(409, { message: NO.moved }); throw redirect(303, `/expert/lessons/${params.id}?did=back`);
  },
  drop: async ({ locals, params, request }) => {
    const me = expert(locals); if ((await request.formData()).get('sure') !== 'yes') return fail(400, { message: 'Tick the box to delete it. Nothing was deleted.' }); let ok; try { ok = await dropLesson(me, params.id); } catch { return fail(503, { message: DOWN }); }
    if (!ok) return fail(409, { message: NO.moved }); throw redirect(303, '/expert/lessons?did=gone');
  },
  look: async ({ locals, params, request }) => {
    const me = expert(locals), p = Look.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: NO.moved }); const { note, version } = p.data, yes = p.data.do === 'yes'; let r;
    try { r = await look(me, params.id, version, yes, note, { numbers: !!p.data.numbers, sensitive: !!p.data.sensitive }); } catch { return fail(503, { message: DOWN, note }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], note }); throw redirect(303, `/expert/lessons?did=${yes ? 'yes' : 'back'}`);
  }
};
