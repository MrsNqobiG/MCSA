import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MOST, lesson, look, markSensitive, takeDown, type Lesson } from '$lib/server/pro-lessons';
import { NO } from '$lib/lesson-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** AD-10 (F245): one lesson, before men read it. */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); const me = admin(locals); let l: Lesson | null;
  try { l = await lesson(me, params.id); } catch { return { most: MOST.note, l: null }; }
  if (l?.partner && l.status !== 'approved' && l.status !== 'live') throw redirect(303, `/admin/lessons/partner/${l.id}`);
  if (!l) throw error(404, 'This lesson is not waiting for you. Its author may have taken it back.'); return { most: MOST.note, l };
};
const Form = z.object({ version: z.coerce.number().int(), note: z.string().max(5000).catch(''), do: z.enum(['yes', 'back', 'mark', 'down']), numbers: z.literal('yes').optional(), sensitive: z.literal('yes').optional() });
export const actions: Actions = {
  /** publish, send back, mark sensitive, or take a live one down */
  default: async ({ locals, params, request }) => {
    const me = admin(locals), p = Form.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: NO.moved, note: '' }); const { note, version, do: what } = p.data, yes = what === 'yes'; let r;
    try {
      if (what === 'mark') r = (await markSensitive(me, params.id, version)) ? { ok: true as const } : { ok: false as const, reason: 'moved' as const };
      else r = what === 'down' ? await takeDown(me, params.id, note, !!p.data.sensitive) : await look(me, params.id, version, yes, note, { numbers: !!p.data.numbers });
    } catch { return fail(503, { message: 'MCSA could not save that. Open the lesson again and see if it went through.', note }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], note }); throw redirect(303, `/admin/lessons?did=${what}`);
  }
};
