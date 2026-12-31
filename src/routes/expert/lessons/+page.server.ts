import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { cut, pagesOf } from '$lib/server/http';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { MOST, STAFF_LESSONS, lessonsFor, newLesson } from '$lib/server/pro-lessons';
import { NO } from '$lib/lesson-says';

const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
/** PR-36 (F245). */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), base = { most: MOST.title, did: url.searchParams.get('did') }, pages = pagesOf(url);
  try {
    const all = await lessonsFor(me, STAFF_LESSONS * pages + 1), mine = cut(all.mine, pages, STAFF_LESSONS), toLook = cut(all.toLook, pages, STAFF_LESSONS);
    return { ...base, down: false, mine: mine.rows, moreMine: mine.next, toLook: toLook.rows, moreToLook: toLook.next };
  } catch { return { ...base, down: true, mine: [], moreMine: null, toLook: [], moreToLook: null }; }
};
export const actions: Actions = {
  start: async ({ locals, request }) => {
    const me = expert(locals), title = z.string().max(300).catch('').parse((await request.formData()).get('title')); let r;
    try { r = await newLesson(me, title); } catch { return fail(503, { message: 'MCSA could not save that. Look at the list to see if it went through.', title }); }
    if (!r.ok) return fail(400, { message: NO[r.reason], title }); throw redirect(303, `/expert/lessons/${r.id}`);
  }
};
