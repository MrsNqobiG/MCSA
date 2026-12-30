import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MOST, refuse, release, requestFor, setResult, startRun, type Request } from '$lib/server/research-requests';
import { NO } from '$lib/request-says';
import { MAX_SHARE } from '$lib/research-workspace.js';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** N76 for the admins, with the checks of RS-04 and the two people of N68 (F271). */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const me = admin(locals), base = { most: MOST, share: MAX_SHARE * 100, did: url.searchParams.get('did') }; let r: Request | null; try { r = await requestFor(me, params.id); } catch { return { ...base, r: null }; } if (!r) throw error(404, 'This request is not here any more.'); return { ...base, r };
};
const DOWN = 'MCSA could not save that. Open the page again to see if it went through.', text = z.string().max(20_000).catch(''), Result = z.object({ method: text, table: text }), Why = z.object({ note: text }), to = (did: string) => redirect(303, `?did=${did}`);
export const actions: Actions = {
  run: async ({ locals, params }) => { const me = admin(locals); let ok; try { ok = await startRun(me, params.id); } catch { return fail(503, { message: DOWN }); } if (!ok) return fail(409, { message: NO.moved }); throw to('run'); },
  result: async ({ locals, params, request }) => { const me = admin(locals), kept = Result.parse(Object.fromEntries(await request.formData())); let r; try { r = await setResult(me, params.id, kept.method, kept.table); } catch { return fail(503, { message: DOWN, kept }); } if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], kept }); throw to('checked'); },
  release: async ({ locals, params }) => { const me = admin(locals); let r; try { r = await release(me, params.id); } catch { return fail(503, { message: DOWN }); } if (!r.ok) return fail(409, { message: NO[r.reason] }); throw to('released'); },
  refuse: async ({ locals, params, request }) => { const me = admin(locals), { note } = Why.parse(Object.fromEntries(await request.formData())); let r; try { r = await refuse(me, params.id, note); } catch { return fail(503, { message: DOWN, note }); } if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], note }); throw to('refused'); }
};
