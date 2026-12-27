import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { BY_MOST, decideOutside, openOutside, WHY_MOST } from '$lib/server/outside-reports';

// plain page: the app's own code is not loaded here
export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, ['moderator', 'admin'], 'moderator role');
const whyOf = (url: URL) => (url.searchParams.get('why') ?? '').trim().slice(0, 200);
const SHUT = { forbidden: 'You are not a moderator any more.', bad_request: 'Write why you open it first.', not_found: 'This is not here any more.', too_many: 'You opened many of these in a short time. Wait a while, then open it again.', locked: 'Private things are closed for now, because something looked wrong. An admin is looking at it.' };

/** N55 (L980). Written down before anything is shown: no record, no facts. */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = staff(locals), why = whyOf(url); if (!why) throw redirect(303, '/moderate');
  const base = { why, whyMost: WHY_MOST, byMost: BY_MOST };
  try { const r = await openOutside(me, params.id, why); return r.ok ? { ...base, one: r.one, shut: null } : { ...base, one: null, shut: SHUT[r.reason] }; }
  catch { return { ...base, one: null, shut: 'This page could not be loaded. Open it again in a moment.' }; }
};
const Decision = z.object({ decision: z.enum(['report', 'no_report']), note: z.string().trim().min(1).max(WHY_MOST), by: z.string().trim().max(BY_MOST) }).refine((d) => d.decision === 'no_report' || d.by);
const NO = { forbidden: 'You are not a moderator any more. Nothing was saved.', bad_request: 'Pick one and write why. If it is reported, write who does it too. Nothing was saved.', decided: 'A colleague decided this already. Your answer was not saved.' };
export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    const me = staff(locals), f = await request.formData(), kept = { decision: String(f.get('decision') ?? ''), note: String(f.get('note') ?? '').slice(0, WHY_MOST + 1), by: String(f.get('by') ?? '').slice(0, BY_MOST + 1) };
    const p = Decision.safeParse(kept); if (!p.success) return fail(400, { ...kept, message: NO.bad_request });
    let r; try { r = await decideOutside(me, params.id, { decision: p.data.decision, why: p.data.note, by: p.data.by }); } catch { return fail(503, { ...kept, message: 'MCSA could not save that. Open this page again to see if it was decided.' }); }
    if (!r.ok) return fail(r.reason === 'forbidden' ? 403 : r.reason === 'decided' ? 409 : 400, { ...kept, message: NO[r.reason] });
    throw redirect(303, '/moderate/outside?did=decided');
  }
};
