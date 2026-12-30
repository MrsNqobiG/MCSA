import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { FMT_DATE_TIME } from '$lib/sa-time';
import { STORES, TOUCHED, WORDS, breachFile, decide, drafts, packs, saveFacts, sayDelay, told, type Out, type Store } from '$lib/server/breach';

// plain page: it has to open when the rest of the app is unwell
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** N64 (F240). Admins only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), id = z.uuid().safeParse(url.searchParams.get('id')), base = { id: id.success ? id.data : '', words: WORDS, stores: TOUCHED as Record<string, string>, now: new Date(Date.now() + 2 * 3_600_000).toISOString().slice(0, 16) };
  try {
    const f = id.success ? await breachFile(me, id.data) : null;
    return { ...base, down: false, f, hours: f ? Math.floor((Date.now() - Date.parse(f.found)) / 3_600_000) : 0, drafts: f ? drafts(f, (d) => FMT_DATE_TIME.format(new Date(d))) : null, packs: f ? await packs(me).catch(() => null) : [] };
  } catch { return { ...base, down: true, f: null, hours: 0, drafts: null, packs: [] }; }
};
const SAY: Record<Exclude<Out, 'ok'>, string> = {
  gone: "This incident is closed, or it says that men's data is not touched. Nothing changed.", bad_words: 'Fill in every box, and not more than fits. Nothing was saved.', bad_time: 'Pick a time after it began and not later than now. Nothing was saved.',
  decide_first: 'Decide first that this was a breach. Nothing changed.', facts_first: 'Write down first what was touched. Nothing changed.', same: 'That was written down already, or somebody was told already. Nothing changed.'
};
const Form = z.object({ id: z.uuid(), happened: z.string().default(''), men: z.string().default(''), done: z.string().default(''), todo: z.string().default(''), words: z.string().default(''), say: z.enum(['breach', 'no_breach']).optional(), who: z.enum(['regulator', 'men']).optional(), at: z.string().default('') });
const step = (run: (me: ReturnType<typeof admin>, f: z.infer<typeof Form>, stores: Store[]) => Promise<Out>) => async ({ locals, request }: { locals: App.Locals; request: Request }) => {
  const me = admin(locals), raw = await request.formData(), all = Object.fromEntries([...raw].map(([k, v]) => [k, String(v).slice(0, WORDS + 400)])) as Record<string, string>, p = Form.safeParse(all), stores = STORES.filter((s) => raw.getAll('stores').includes(s)), kept = { ...all, stores: stores.join(' ') } as Record<string, string>;
  if (!p.success) return fail(400, { message: SAY.gone, kept });
  let out; try { out = await run(me, p.data, stores); } catch { return fail(503, { message: 'MCSA could not save that. Open the page again to see if it went through.', kept }); }
  if (out !== 'ok') return fail(out === 'bad_words' || out === 'bad_time' ? 400 : 409, { message: SAY[out], kept });
  throw redirect(303, `/admin/incidents/breach?id=${p.data.id}`);
};
export const actions: Actions = {
  facts: step((me, f, stores) => saveFacts(me, f.id, { happened: f.happened, stores, men: f.men, done: f.done, todo: f.todo })),
  decide: step(async (me, f) => (f.say ? decide(me, f.id, f.say === 'breach', f.words) : 'bad_words')),
  told: step(async (me, f) => (f.who ? told(me, f.id, f.who, new Date(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(f.at) ? f.at + ':00+02:00' : NaN)) : 'bad_time')),
  delay: step((me, f) => sayDelay(me, f.id, f.words))
};
