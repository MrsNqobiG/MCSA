import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { addSession, closeStudy, dropStudy, MOST, openStudy, register, saveStudy, type Study } from '$lib/server/studies';
import { dropFinding, findingsOf, MOST_WORDS, quarters, showFinding, writeFinding, type Finding } from '$lib/server/study-findings';
import { letterOf, MOST_BYTES, putLetter, type Letter } from '$lib/server/study-letter';
import { DOWN, NO, NO_FINDING, NO_LETTER, NO_QUESTION } from '$lib/study-says';
import { CHOICES, MOST_ASK, MOST_CHOICE, MOST_QUESTIONS, saveQuestions, TIMES, totalsOf, type Total } from '$lib/server/study-questions';
import { makeRequest, requestsOf, type Request } from '$lib/server/research-requests';
import { NO as NO_REQUEST } from '$lib/request-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** RS-02 (F270): one study. Rounded totals, never who. */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const me = admin(locals), base = { most: { ...MOST, words: MOST_WORDS }, quarters: quarters(), did: url.searchParams.get('did'), ask: { times: TIMES, most: MOST_QUESTIONS, ask: MOST_ASK, choice: MOST_CHOICE, choices: CHOICES } }; let s: Study | undefined, requests: Request[], findings: Finding[], totals: Total[], letter: Letter | null; try { [[s], requests, findings, totals, letter] = await Promise.all([register(me, params.id), requestsOf(me, params.id), findingsOf(me, params.id), totalsOf(me, params.id), letterOf(me, params.id)]); } catch { return { ...base, letter: null, totals: [] as Total[], s: null, requests: [], findings: [] }; } if (!s) throw error(404, 'This study is not here any more.'); return { ...base, letter, totals, s, findings, requests: requests.map((r) => ({ id: r.id, team: r.team, state: r.state, late: r.late })) };
};
const text = z.string().max(5000).catch(''), Save = z.object({ version: z.coerce.number().int(), title: text, about: text, collects: text, ethicsBy: text, ethicsRef: text, answers: z.array(z.string().max(2)).max(7) }), Open = z.object({ version: z.coerce.number().int(), how: text });
const Session = z.object({ at: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/), format: text, recorded: text }), Team = z.object({ team: text }), Sure = z.object({ sure: z.literal('yes') });
const Found = z.object({ quarter: text, found: text, did: text }), One = z.object({ id: text, sure: text });
const Asked = z.object({ version: z.coerce.number().int(), ask: z.array(text).max(MOST_QUESTIONS), choices: z.array(text).max(MOST_QUESTIONS), at: z.array(z.coerce.number().int()).max(MOST_QUESTIONS) });
const to = (id: string, did: string) => redirect(303, `/admin/studies/${id}?did=${did}`);
export const actions: Actions = {
  save: async ({ locals, params, request }) => {
    const me = admin(locals), f = await request.formData(), p = Save.safeParse({ ...Object.fromEntries(f), answers: f.getAll('answers') }); if (!p.success) return fail(400, { message: NO.moved }); const { version, ...kept } = p.data; let r; try { r = await saveStudy(me, params.id, version, kept); } catch { return fail(503, { message: DOWN, kept }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], kept }); throw to(params.id, 'saved');
  },
  letter: async ({ locals, params, request }) => {
    const me = admin(locals), f = (await request.formData()).get('letter'); if (!(f instanceof File) || !f.size) return fail(400, { message: NO_LETTER.no_file }); if (f.size > MOST_BYTES) return fail(413, { message: NO_LETTER.too_big });
    let r; try { r = await putLetter(me, params.id, Buffer.from(await f.arrayBuffer())); } catch { return fail(503, { message: DOWN }); } if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO_LETTER[r.reason] }); throw to(params.id, 'letter');
  },
  questions: async ({ locals, params, request }) => {
    const me = admin(locals), f = await request.formData(), p = Asked.safeParse({ version: f.get('version'), ask: f.getAll('ask'), choices: f.getAll('choices'), at: f.getAll('at') }); if (!p.success) return fail(400, { message: NO.moved });
    const { version, ask, choices, at } = p.data, asked = ask.map((a, i) => ({ ask: a, choices: (choices[i] ?? '').split('\n'), at: at[i] ?? 0 })); let r; try { r = await saveQuestions(me, params.id, version, asked); } catch { return fail(503, { message: DOWN, asked }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO_QUESTION[r.reason], asked }); throw to(params.id, 'questions');
  },
  open: async ({ locals, params, request }) => {
    const me = admin(locals), p = Open.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: NO.moved }); const { how } = p.data; let r; try { r = await openStudy(me, params.id, p.data.version, how); } catch { return fail(503, { message: DOWN, how }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], how }); throw to(params.id, 'open');
  },
  session: async ({ locals, params, request }) => {
    const me = admin(locals), f = Object.fromEntries(await request.formData()), p = Session.safeParse(f); if (!p.success) return fail(400, { message: 'Choose a day and a time. Nothing was saved.' }); const typed = p.data; let r; try { r = await addSession(me, params.id, new Date(`${typed.at}:00+02:00`), typed.format, typed.recorded); } catch { return fail(503, { message: DOWN, typed }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], typed }); throw to(params.id, 'session');
  },
  link: async ({ locals, params, request, url }) => {
    const me = admin(locals), { team } = Team.parse(Object.fromEntries(await request.formData())); let r; try { r = await makeRequest(me, params.id, team); } catch { return fail(503, { message: DOWN, team }); }
    return r.ok ? { link: `${url.origin}/studies/request/${r.code}` } : fail(r.reason === 'moved' ? 409 : 400, { message: NO_REQUEST[r.reason], team });
  },
  found: async ({ locals, params, request }) => {
    const me = admin(locals), note = Found.parse(Object.fromEntries(await request.formData())); let r; try { r = await writeFinding(me, params.id, note); } catch { return fail(503, { message: DOWN, note }); }
    if (!r.ok) return fail(r.reason === 'gone' || r.reason === 'twice' ? 409 : 400, { message: NO_FINDING[r.reason], note }); throw to(params.id, 'found');
  },
  show: async ({ locals, params, request }) => {
    const me = admin(locals), p = One.parse(Object.fromEntries(await request.formData())); let r; try { r = await showFinding(me, params.id, p.id, p.sure === 'yes'); } catch { return fail(503, { message: DOWN }); }
    if (!r.ok) return fail(r.reason === 'gone' ? 409 : 400, { message: NO_FINDING[r.reason] }); throw to(params.id, 'shown');
  },
  dropFound: async ({ locals, params, request }) => {
    const me = admin(locals), p = One.parse(Object.fromEntries(await request.formData())); let ok; try { ok = await dropFinding(me, params.id, p.id); } catch { return fail(503, { message: DOWN }); } if (!ok) return fail(409, { message: NO_FINDING.gone }); throw to(params.id, 'unfound');
  },
  close: async ({ locals, params, request }) => {
    const me = admin(locals); if (!Sure.safeParse(Object.fromEntries(await request.formData())).success) return fail(400, { message: 'Tick the box first. Nothing changed.' }); let ok; try { ok = await closeStudy(me, params.id); } catch { return fail(503, { message: DOWN }); } if (!ok) return fail(409, { message: NO.moved }); throw to(params.id, 'closed');
  },
  drop: async ({ locals, params, request }) => {
    const me = admin(locals); if (!Sure.safeParse(Object.fromEntries(await request.formData())).success) return fail(400, { message: 'Tick the box first. Nothing changed.' }); let ok; try { ok = await dropStudy(me, params.id); } catch { return fail(503, { message: DOWN }); } if (!ok) return fail(409, { message: NO.moved }); throw redirect(303, '/admin/studies?gone');
  }
};
