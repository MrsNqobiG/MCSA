import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { cut, pagesOf } from '$lib/server/http';
import { requireStaff } from '$lib/server/authz';
import { askHow, checkInDesk, CHECKINS_PAGE, MOST } from '$lib/server/quality-checkin';

export const csr = false;
/** F358 (PR-44, N112), the staff side. */
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  const me = admin(locals); setHeaders({ 'cache-control': 'no-store' }); const pages = pagesOf(url), base = { most: MOST.ask, key: randomUUID(), to: url.searchParams.get('to')?.slice(0, 100) ?? '', sentNow: url.searchParams.get('did') === 'sent' };
  try { const { who, look, list } = await checkInDesk(me, CHECKINS_PAGE * pages + 1), { rows, next } = cut(list, pages, CHECKINS_PAGE); return { ...base, down: false, who, look, list: rows, next }; } catch { return { ...base, down: true, who: [], look: [], list: [], next: null }; }
};
const Form = z.object({ key: z.uuid(), who: z.string().max(100), words: z.string().max(5000) });
const WHY = { words: `Write 3 to ${MOST.ask} letters. Nothing was sent.`, who: 'Pick a professional from the list. Nothing was sent.', open: 'He still has a question from the team to answer. Nothing was sent.' };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = admin(locals), p = Form.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: 'Something is missing or too long. Nothing was sent.', kept: null }); const kept = p.data; let r;
    try { r = await askHow(me, kept.key, kept.who, kept.words); } catch { return fail(503, { message: 'MCSA didn\'t answer in time. Press Send again: he gets it once.', kept }); }
    if (!r.ok) return fail(400, { message: WHY[r.reason], kept }); throw redirect(303, '/admin/sessions/check-in?did=sent');
  }
};
