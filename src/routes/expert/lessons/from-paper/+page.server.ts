import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { MOST, newLesson } from '$lib/server/pro-lessons';
import { MOST_PAPER, outline } from '$lib/server/paper-outline';
import { NO } from '$lib/lesson-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
/** PR-38 (F249). The paper is never saved or logged. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3'); expert(locals); return { most: MOST, paper: MOST_PAPER };
};
const text = z.string().max(20_000).catch('');
export const actions: Actions = {
  read: async ({ locals, request }) => {
    expert(locals); const p = z.string().parse((await request.formData()).get('paper') ?? '').replace(/\r\n?/g, '\n').trim();
    if (!p) return fail(400, { message: 'Paste the words of the paper first.' }); if (p.length > MOST_PAPER) return fail(400, { paper: p, message: `Your paper is ${p.length.toLocaleString('en-ZA')} letters, and this takes ${MOST_PAPER.toLocaleString('en-ZA')}. Take a part out and try again. Nothing was cut.` }); // F519: the box used to cut a long paste short without a word
    const o = outline(p); return { read: { ...o, title: '', body: o.headings.join('\n\n').slice(0, MOST.body), sources: '' } };
  },
  keep: async ({ locals, request }) => {
    const me = expert(locals), f = await request.formData(), kept = { title: text.parse(f.get('title')), body: text.parse(f.get('body')), sources: text.parse(f.get('sources')), sensitive: f.get('sensitive') === 'yes' }, read = { ...kept, headings: [], words: [], topics: [] }; let r;
    if (f.get('rights') !== 'yes') return fail(400, { message: 'Tick the box if you may use this paper. If you may not, it can’t become a lesson. Nothing was saved.', read });
    if (!kept.sources.trim()) return fail(400, { message: 'Name the paper under Sources. Nothing was saved.', read });
    try { r = await newLesson(me, kept.title, { ...kept, goals: [] }); } catch { return fail(503, { message: 'MCSA could not save that. Look at My lessons to see if it went through.', read }); }
    if (!r.ok) return fail(400, { message: NO[r.reason], read }); throw redirect(303, `/expert/lessons/${r.id}?did=saved`);
  }
};
