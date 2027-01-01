import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { cut, pagesOf } from '$lib/server/http';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { myTalks, propose, TALKS_PAGE, withdraw } from '$lib/server/pro-talks';
import { NO } from '$lib/talk-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
/** PR-39 (F246). */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), did = url.searchParams.get('did'), pages = pagesOf(url);
  try { const { rows, next } = cut(await myTalks(me, TALKS_PAGE * pages + 1), pages, TALKS_PAGE); return { did, pages, next, down: false, talks: rows }; } catch { return { did, pages, next: null, down: true, talks: [] }; }
};
const line = (min: number, max: number, say: string) => z.string(say).trim().min(min, say).max(max, say), yesNo = (say: string) => z.enum(['yes', 'no'], say).transform((v) => v === 'yes');
const Talk = z.object({
  title: line(3, 80, 'Give it a name of 3 to 80 letters.'), about: line(10, 800, 'Say what it is about in 10 to 800 letters.'),
  from: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, 'Give the day and time.').transform((s) => new Date(`${s}:00+02:00`)).refine((d) => !Number.isNaN(d.getTime()), 'Give the day and time.'),
  minutes: z.coerce.number('Say how long it is.').int().min(15, 'It lasts 15 minutes at least.').max(180, 'It lasts 3 hours at most.'), kind: z.enum(['audio', 'video'], 'Pick voice or video.'),
  wordsPlan: line(3, 300, 'Say how a man who can’t hear will follow it.'), questions: yesNo('Say if men may ask questions.'), mayRecord: yesNo('Say if it may be recorded.')
});
export const actions: Actions = {
  propose: async ({ locals, request }) => {
    const me = expert(locals), f = Object.fromEntries(await request.formData()), p = Talk.safeParse(f), typed = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, String(v).slice(0, 1000)])) as Record<string, string>;
    if (!p.success) return fail(400, { typed, message: `${p.error.issues[0].message} Nothing was sent.` }); let r;
    try { r = await propose(me, p.data); } catch { return fail(503, { typed, message: 'MCSA could not save that. Look at the list to see if it went through.' }); }
    if (!r.ok) return fail(400, { typed, message: NO[r.reason] }); throw redirect(303, '/expert/talks?did=sent');
  },
  back: async ({ locals, request }) => {
    const me = expert(locals), raw = Object.fromEntries(await request.formData()), off = { id: String(raw.id ?? ''), why: String(raw.why ?? '').slice(0, 1000) }, p = z.object({ id: z.uuid(), why: z.string().max(1000).default('') }).safeParse(raw); if (!p.success) return fail(400, { off, message: NO.gone }); let r; // F519: a no gives the words back
    try { r = await withdraw(me, p.data.id, p.data.why); } catch { return fail(503, { off, message: 'MCSA could not save that. Look at the list to see if it went through.' }); }
    if (!r.ok) return fail(r.reason === 'gone' ? 409 : 400, { off, message: NO[r.reason] }); throw redirect(303, `/expert/talks?did=${r.off ? 'off' : 'back'}`);
  }
};
