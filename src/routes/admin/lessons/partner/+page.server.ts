import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MOST, newLesson } from '$lib/server/pro-lessons';
import { NO } from '$lib/lesson-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** CP-04 (F251): an admin starts a partner's lesson. Admins only. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => { setHeaders({ 'cache-control': 'no-store' }); admin(locals); return { most: MOST }; };
const Form = z.object({ partner: z.string().max(5000).catch(''), title: z.string().max(5000).catch('') });
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = admin(locals), f = Form.parse(Object.fromEntries(await request.formData())); let r;
    try { r = await newLesson(me, f.title, undefined, f.partner); } catch { return fail(503, { message: 'MCSA could not save that. Look at Lessons to publish to see if it went through.', ...f }); }
    if (!r.ok) return fail(400, { message: NO[r.reason], ...f }); throw redirect(303, `/admin/lessons/partner/${r.id}`);
  }
};
