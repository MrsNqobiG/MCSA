import { pagesOf } from '$lib/server/http';
import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { deletionProgress, GONE_DAYS } from '$lib/server/deletion-progress';
import { DAYS, KINDS, OUTCOMES, SOON, WAYS, WORDS, closeRequest, noteRequest, openRequest, reopenRequest, request, CLOSED_PAGE, requests, takeRequest, today, yearly, type Out } from '$lib/server/rights-requests';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** N65 (F239). Admins only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), id = z.uuid().safeParse(url.searchParams.get('id')), base = { words: WORDS, days: DAYS, soon: SOON, today: today(), asked: url.searchParams.has('id') };
  const pages = pagesOf(url), many = CLOSED_PAGE * pages;
  try {
    const one = id.success ? await request(me, id.data) : null, got = one ? [] : await requests(me, many + 1), closed = got.filter((r) => r.closed), next = closed.length > many ? pages + 1 : null;
    return { ...base, down: false, next, goneDays: GONE_DAYS, progress: one ? null : await deletionProgress(me).catch(() => null), one, all: [...got.filter((r) => !r.closed), ...closed.slice(0, many)], years: one ? [] : await yearly(me) };
  } catch { return { ...base, down: true, next: null, goneDays: GONE_DAYS, progress: null, one: null, all: [], years: [] }; }
};
const SAY: Record<Exclude<Out, 'ok'>, string> = { gone: 'This was closed or opened again while your page was open. Nothing changed.', bad_words: 'Write something first, and not more than fits. Nothing was saved.', same: 'You have this one already. Nothing changed.' };
const DOWN = 'MCSA could not save that. Open the page again to see if it went through.';
const Form = z.object({ id: z.uuid(), words: z.string().max(WORDS + 400).default(''), outcome: z.enum(OUTCOMES).optional() });
const step = (run: (me: ReturnType<typeof admin>, f: z.infer<typeof Form>) => Promise<Out>) => async ({ locals, request: r }: { locals: App.Locals; request: Request }) => {
  const me = admin(locals), raw = Object.fromEntries(await r.formData()), p = Form.safeParse(raw), kept = { box: String(raw.box ?? ''), words: String(raw.words ?? '').slice(0, WORDS + 400), outcome: String(raw.outcome ?? '').slice(0, 20) };
  if (!p.success) return fail(400, { message: SAY.gone, kept });
  let out; try { out = await run(me, p.data); } catch { return fail(503, { message: DOWN, kept }); }
  if (out !== 'ok') return fail(out === 'bad_words' ? 400 : 409, { message: SAY[out], kept });
  throw redirect(303, `/admin/rights?id=${p.data.id}`);
};
export const actions: Actions = {
  open: async ({ locals, request: r }) => {
    const me = admin(locals), p = z.object({ kind: z.enum(KINDS), way: z.enum(WAYS), came: z.string().max(10) }).safeParse(Object.fromEntries(await r.formData())), kept = { box: 'open', words: '', outcome: '' };
    let out; try { out = p.success ? await openRequest(me, p.data.kind, p.data.way, p.data.came) : ({ ok: false } as const); } catch { return fail(503, { message: DOWN, kept }); }
    if (!out.ok) return fail(400, { message: 'Pick the day it reached us. It can not be later than today. Nothing was saved.', kept });
    throw redirect(303, `/admin/rights?id=${out.id}`);
  },
  take: step((me, f) => takeRequest(me, f.id)),
  note: step((me, f) => noteRequest(me, f.id, f.words)),
  close: step(async (me, f) => (f.outcome ? closeRequest(me, f.id, f.outcome, f.words) : 'bad_words')),
  again: step((me, f) => reopenRequest(me, f.id, f.words))
};
