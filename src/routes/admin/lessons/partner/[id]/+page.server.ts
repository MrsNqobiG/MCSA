import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MOST, dropLesson, lesson, saveLesson, takeBack, type Lesson } from '$lib/server/pro-lessons';
import { NO } from '$lib/lesson-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role'), DOWN = 'MCSA could not save that. Copy your words, open the lesson again and see if it went through.';
/** CP-04 (F251): one partner's lesson, any admin. A professional's own lesson is never opened here. */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); const me = admin(locals), base = { most: MOST, did: url.searchParams.get('did') }; let l: Lesson | null;
  try { l = await lesson(me, params.id); } catch { return { ...base, l: null }; }
  if (!l?.partner) throw error(404, 'There is no partner’s lesson here. Another admin may have deleted it.'); return { ...base, l };
};
const text = z.string().max(20_000).catch(''); // the real limits are in check(), so the words come back
const Form = z.object({ version: z.coerce.number().int(), title: text, body: text, sources: text, goals: z.array(text).max(MOST.goals) });
export const actions: Actions = {
  save: async ({ locals, params, request }) => {
    const me = admin(locals), f = await request.formData(), p = Form.safeParse({ ...Object.fromEntries(f), goals: f.getAll('goal') }); if (!p.success) return fail(400, { message: NO.moved });
    const { version, ...words } = p.data, kept = { ...words, sensitive: f.get('sensitive') === 'yes' }, sign = f.get('do') === 'sign'; let r;
    if (sign && f.get('signed') !== 'yes') return fail(400, { message: 'Tick the box to say the partner agreed. Nothing was saved yet.', kept });
    try { r = await saveLesson(me, params.id, version, kept, sign); } catch { return fail(503, { message: DOWN, kept }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], kept }); throw redirect(303, `/admin/lessons/partner/${params.id}?did=${sign ? 'sent' : 'saved'}`);
  },
  back: async ({ locals, params }) => {
    const me = admin(locals); let ok; try { ok = await takeBack(me, params.id); } catch { return fail(503, { message: DOWN }); }
    if (!ok) return fail(409, { message: NO.moved }); throw redirect(303, `/admin/lessons/partner/${params.id}?did=back`);
  },
  drop: async ({ locals, params, request }) => {
    const me = admin(locals); if ((await request.formData()).get('sure') !== 'yes') return fail(400, { message: 'Tick the box to delete it. Nothing was deleted.' }); let ok; try { ok = await dropLesson(me, params.id); } catch { return fail(503, { message: DOWN }); }
    if (!ok) return fail(409, { message: NO.moved }); throw redirect(303, '/admin/lessons?did=gone');
  }
};
