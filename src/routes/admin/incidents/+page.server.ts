import { pagesOf } from '$lib/server/http';
import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { TITLE, WORDS, addNote, admins, closeIncident, giveRole, incident, INCIDENTS_PAGE, incidents, openIncident, reopenIncident, sayData, type Out } from '$lib/server/incidents';

// plain page: it has to open when the rest of the app is unwell
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** N63 (F237). Admins only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), id = z.uuid().safeParse(url.searchParams.get('id')), base = { title: TITLE, words: WORDS, asked: url.searchParams.has('id'), now: new Date(Date.now() + 2 * 3_600_000).toISOString().slice(0, 16) };
  const pages = pagesOf(url), many = INCIDENTS_PAGE * pages;
  try { const one = id.success ? await incident(me, id.data) : null, all = one ? [] : await incidents(me, many + 1); return { ...base, down: false, next: all.length > many ? pages + 1 : null, one, admins: one ? await admins() : [], all: all.slice(0, many) }; } catch { return { ...base, down: true, next: null, one: null, admins: [], all: [] }; }
};
const SAY: Record<Exclude<Out, 'ok'>, string> = {
  gone: 'This was closed or opened again while your page was open. Nothing changed.', bad_words: 'Write something first, and not more than fits. Nothing was saved.', bad_time: 'Pick a time that is not later than now. Nothing was saved.',
  no_such: 'That is not an admin. Nothing changed.', say_data: "Say first if men's data may be touched. It is still open.", same: 'That was said already. Nothing changed.',
  decide: 'Decide first if this was a breach. It is still open.', tell: 'This was a breach. First write down when the Regulator was told, and when the men were told or why not. Nothing changed.'
};
const DOWN = 'MCSA could not save that. Open the page again to see if it went through.';
const Form = z.object({ id: z.uuid(), words: z.string().max(WORDS + 400).default(''), role: z.enum(['lead', 'ops']).optional(), who: z.string().max(60).default(''), data: z.enum(['maybe', 'no']).optional() });
const step = (run: (me: ReturnType<typeof admin>, f: z.infer<typeof Form>) => Promise<Out>) => async ({ locals, request }: { locals: App.Locals; request: Request }) => {
  const me = admin(locals), raw = Object.fromEntries(await request.formData()), p = Form.safeParse(raw), kept = String(raw.words ?? '').slice(0, WORDS + 400), box = String(raw.box ?? '');
  if (!p.success) return fail(400, { message: SAY.gone, kept, box });
  let r; try { r = await run(me, p.data); } catch { return fail(503, { message: DOWN, kept, box }); }
  if (r !== 'ok') return fail(r === 'bad_words' ? 400 : 409, { message: SAY[r], kept, box });
  throw redirect(303, `/admin/incidents?id=${p.data.id}`);
};
export const actions: Actions = {
  open: async ({ locals, request }) => {
    const me = admin(locals), f = await request.formData(), title = String(f.get('title') ?? '').slice(0, TITLE + 200), at = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/).safeParse(f.get('started'));
    let r; try { r = await openIncident(me, title, new Date(at.success ? at.data + ':00+02:00' : NaN)); } catch { return fail(503, { message: DOWN, kept: title, box: 'title' }); }
    if (!r.ok) return fail(400, { message: SAY[r.reason], kept: title, box: 'title' });
    throw redirect(303, `/admin/incidents?id=${r.id}`);
  },
  note: step((me, f) => addNote(me, f.id, f.words)),
  role: step(async (me, f) => (f.role ? giveRole(me, f.id, f.role, f.who) : 'no_such')),
  data: step(async (me, f) => (f.data ? sayData(me, f.id, f.data === 'maybe') : 'gone')),
  close: step((me, f) => closeIncident(me, f.id, f.words)),
  again: step((me, f) => reopenIncident(me, f.id, f.words))
};
