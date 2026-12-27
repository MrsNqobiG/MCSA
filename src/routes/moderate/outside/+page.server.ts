import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { FACTS_MOST, KINDS, noteOutside, outsideList } from '$lib/server/outside-reports';

// plain page: the app's own code is not loaded here
export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, ['moderator', 'admin'], 'moderator role');
const fromOf = (url: URL) => { const f = url.searchParams.get('from'); return f && /^[0-9a-f-]{36}$/i.test(f) ? f : null; };

/** N55 (L980). Who and when only: the facts open on their own page, behind a reason, and that is written down. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = staff(locals), base = { most: FACTS_MOST, from: fromOf(url), did: url.searchParams.get('did') };
  try { return { ...base, list: await outsideList(me) }; } catch { return { ...base, list: null }; }
};
const Facts = z.object({ kind: z.enum(KINDS), facts: z.string().trim().min(1).max(FACTS_MOST) });
const NO = { forbidden: 'You are not a moderator any more. Nothing was saved.', bad_request: 'Pick one, and write the facts. Nothing was saved.' };
export const actions: Actions = {
  default: async ({ locals, url, request }) => {
    const me = staff(locals), f = await request.formData(), kind = String(f.get('kind') ?? ''), facts = String(f.get('facts') ?? '').slice(0, FACTS_MOST + 1), kept = { kind, facts };
    const p = Facts.safeParse(kept); if (!p.success) return fail(400, { ...kept, message: NO.bad_request });
    let r; try { r = await noteOutside(me, { ...p.data, reportId: fromOf(url) }); } catch { return fail(503, { ...kept, message: 'MCSA could not save that. Try again. Your words are still here.' }); }
    if (!r.ok) return fail(r.reason === 'forbidden' ? 403 : 400, { ...kept, message: NO[r.reason] });
    throw redirect(303, '/moderate/outside?did=noted');
  }
};
