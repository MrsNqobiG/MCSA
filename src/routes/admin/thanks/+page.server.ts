import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { cut, pagesOf } from '$lib/server/http';
import { requireStaff } from '$lib/server/authz';
import { MOST, thank, THANKS_PAGE, toThank } from '$lib/server/staff-thanks';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** PR-44, the staff side (F247). */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); const me = admin(locals), pages = pagesOf(url), base = { most: MOST, key: randomUUID(), sentNow: url.searchParams.get('did') === 'sent' };
  try { const { who, sent } = await toThank(me, THANKS_PAGE * pages + 1), { rows, next } = cut(sent, pages, THANKS_PAGE); return { ...base, down: false, who, sent: rows, next }; } catch { return { ...base, down: true, who: [], sent: [], next: null }; }
};
const Form = z.object({ key: z.uuid(), who: z.string().max(100), words: z.string().max(5000), award: z.string().max(200) });
const WHY = { words: `Write 3 to ${MOST.words} letters. Nothing was sent.`, award: `An award name has 3 to ${MOST.award} letters. Nothing was sent.`, who: 'Pick a professional from the list. Nothing was sent.' };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = admin(locals), p = Form.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: 'Something is missing or too long. Nothing was sent.', kept: null }); const kept = p.data; let r;
    try { r = await thank(me, kept.key, kept.who, kept.words, kept.award); } catch { return fail(503, { message: 'MCSA didn’t answer in time. Press Send again: he gets it once.', kept }); }
    if (!r.ok) return fail(400, { message: WHY[r.reason], kept }); throw redirect(303, '/admin/thanks?did=sent');
  }
};
