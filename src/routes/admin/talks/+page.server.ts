import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { cut, pagesOf } from '$lib/server/http';
import { requireStaff } from '$lib/server/authz';
import { schedule, sendBack, TALKS_PAGE, talksToPlan } from '$lib/server/pro-talks';
import { NO } from '$lib/talk-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role'), DOWN = 'MCSA could not save that. Open this page again to see if it went through.';
/** PR-39, the staff side (F246). */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); const me = admin(locals), did = url.searchParams.get('did'), pages = pagesOf(url);
  try { const { rows, next } = cut(await talksToPlan(me, TALKS_PAGE * pages + 1), pages, TALKS_PAGE); return { did, pages, next, down: false, talks: rows }; } catch { return { did, pages, next: null, down: true, talks: [] }; }
};
const Plan = z.object({ id: z.uuid(NO.gone), from: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, 'Give the day and time.').transform((s) => new Date(`${s}:00+02:00`)).refine((d) => !Number.isNaN(d.getTime()), 'Give the day and time.'), join: z.url({ protocol: /^https$/, error: 'The page where men join must start with https://' }).max(300, 'The link is too long.') });
const Back = z.object({ id: z.uuid(), note: z.string().trim().min(1).max(1000) });
export const actions: Actions = {
  plan: async ({ locals, request }) => {
    const me = admin(locals), f = Object.fromEntries(await request.formData()), p = Plan.safeParse(f), typed = { id: String(f.id), from: String(f.from ?? '').slice(0, 40), join: String(f.join ?? '').slice(0, 400), note: '' }; if (!p.success) return fail(400, { typed, message: `${p.error.issues[0].message} Nothing was saved.` }); let r;
    try { r = await schedule(me, p.data.id, p.data.from, p.data.join); } catch { return fail(503, { typed, message: DOWN }); }
    if (!r.ok) return fail(r.reason === 'gone' ? 409 : 400, { typed, message: NO[r.reason] }); throw redirect(303, '/admin/talks?did=planned');
  },
  back: async ({ locals, request }) => {
    const me = admin(locals), f = Object.fromEntries(await request.formData()), p = Back.safeParse(f); if (!p.success) return fail(400, { typed: null, message: 'Write what must change, in 1,000 letters at most. Nothing was saved.' }); let r;
    try { r = await sendBack(me, p.data.id, p.data.note); } catch { return fail(503, { typed: { id: p.data.id, note: p.data.note, from: '', join: '' }, message: DOWN }); }
    if (!r.ok) return fail(409, { typed: null, message: NO[r.reason] }); throw redirect(303, '/admin/talks?did=back');
  }
};
