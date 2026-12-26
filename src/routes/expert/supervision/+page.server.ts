import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import cfg from '../../../../config/supervision.v0.json';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { askSupport, book, flag, held, letGo, supportAsked, times, unflag, whoSupervises } from '$lib/server/supervision';

// plain page: the app's own code is not loaded here
export const csr = false;
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
/** N48 (F267). What he may do is checked in supervision.ts. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), base = { did: url.searchParams.get('did'), topics: cfg.topics as Record<string, string>, support: cfg.support };
  try {
    const lead = await whoSupervises();
    return { ...base, down: false, lead: lead ? lead.id === me.accountId ? ('me' as const) : ('other' as const) : null, held: await held(me), times: await times(me), asked: await supportAsked(me.accountId) };
  } catch { return { ...base, down: true, lead: null, held: [], times: [], asked: false }; }
};
const DOWN = 'MCSA could not save that. Look at the page again to see if it went through.', GONE = 'That can’t be done any more: it changed since you opened this page. Nothing was saved.';
const Id = z.object({ id: z.uuid() }), Flag = Id.extend({ topic: z.string().max(20) });
const end = async (run: () => Promise<boolean>, did: string) => { let ok; try { ok = await run(); } catch { return fail(503, { message: DOWN }); } if (!ok) return fail(409, { message: GONE }); throw redirect(303, `/expert/supervision?did=${did}`); };
export const actions: Actions = {
  flag: async ({ locals, request }) => { const me = expert(locals), p = Flag.safeParse(Object.fromEntries(await request.formData())); return p.success ? end(async () => (await flag(me, p.data.id, p.data.topic)) === 'ok', 'flagged') : fail(400, { message: 'Pick what you want help with. Nothing was flagged.' }); },
  unflag: async ({ locals, request }) => { const me = expert(locals), p = Id.safeParse(Object.fromEntries(await request.formData())); return end(async () => p.success && (await unflag(me, p.data.id)), 'unflagged'); },
  book: async ({ locals, request }) => { const me = expert(locals), p = Id.safeParse(Object.fromEntries(await request.formData())); return end(async () => p.success && (await book(me, p.data.id)), 'booked'); },
  letgo: async ({ locals, request }) => { const me = expert(locals), p = Id.safeParse(Object.fromEntries(await request.formData())); return end(async () => p.success && (await letGo(me, p.data.id)), 'letgo'); },
  support: async ({ locals, request }) => { const me = expert(locals), p = z.object({ want: z.enum(['yes', 'no']) }).safeParse(Object.fromEntries(await request.formData())); return end(async () => { if (!p.success) return false; await askSupport(me, p.data.want === 'yes'); return true; }, p.data?.want === 'yes' ? 'asked' : 'unasked'); }
};
