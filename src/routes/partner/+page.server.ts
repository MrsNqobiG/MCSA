import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { limited } from '$lib/server/ratelimit';
import { pagesOf } from '$lib/server/http';
import type { Actions, PageServerLoad } from './$types';
import { complete, DAYS, FEWEST, opened, send, takeBack } from '$lib/server/partners';
import { LESSONS_PAGE, MOST, newLesson, partnerLessons } from '$lib/server/pro-lessons';
import { partnerHere, signedIn } from '$lib/server/partner-form';
import { DOWN, NO } from '$lib/partner-says';
import { NO as LESSON_NO } from '$lib/lesson-says';

// plain page: the app's own code is not loaded here
export const csr = false;
/** CP-05 (F268): a community partner's own page. Totals only; nothing here names or counts a man. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const id = signedIn(locals, '/partner'), base = { did: url.searchParams.get('did'), days: DAYS, fewest: FEWEST, most: MOST }, p = await partnerHere(id);
  if (!p) throw error(404, 'This page is for community partners. Men find them under Community partners.'); if (p === 'down') return { ...base, p: null, ready: false, lessons: [], next: null, seen: [] };
  const pages = pagesOf(url), most = LESSONS_PAGE * pages;
  try { const all = await partnerLessons(p.id, true, most + 1), lessons = all.slice(0, most), n = new Map((await opened(p.id, [p.id, ...lessons.map((l) => l.id)])).map((o) => [o.what, o.n])); return { ...base, p, ready: complete(p), lessons: lessons.map((l) => ({ ...l, n: n.get(l.id) ?? null })), next: all.length > most ? pages + 1 : null, seen: [n.get(p.id) ?? null] }; }
  catch { return { ...base, p, ready: complete(p), lessons: null, next: null, seen: [] }; }
};
const Send = z.object({ version: z.coerce.number().int() }), Start = z.object({ title: z.string().max(5000).catch('') });
export const actions: Actions = {
  send: async ({ locals, request }) => {
    const id = signedIn(locals, '/partner'), p = Send.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: NO.moved }); let r;
    if (await limited(`partner:${id}`, 60, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved. Try again in an hour.' });
    try { r = await send(id, p.data.version); } catch { return fail(503, { message: DOWN }); } if (!r.ok) return fail(409, { message: NO[r.reason] }); throw redirect(303, '/partner?did=sent');
  },
  back: async ({ locals }) => {
    const id = signedIn(locals, '/partner'); let ok; try { ok = await takeBack(id); } catch { return fail(503, { message: DOWN }); } if (!ok) return fail(409, { message: NO.moved }); throw redirect(303, '/partner?did=back');
  },
  lesson: async ({ locals, request }) => {
    const accountId = signedIn(locals, '/partner'), { title } = Start.parse(Object.fromEntries(await request.formData())); let r;
    if (await limited(`partner:${accountId}`, 60, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved. Try again in an hour.', title });
    try { r = await newLesson({ accountId, role: 'partner' }, title); } catch { return fail(503, { message: DOWN, title }); } if (!r.ok) return fail(400, { message: LESSON_NO[r.reason], title }); throw redirect(303, `/partner/lessons/${r.id}`);
  }
};
