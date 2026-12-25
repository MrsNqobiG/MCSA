import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { answerPassOn, hisPassOn } from '$lib/server/referrals';

/** PR-33, the man's side (F222). His own only; one answer for "not yours" and "not there". */
const Id = z.uuid();
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { state: 'signed_out' as const, r: null };
  if (!Id.safeParse(params.id).success) return { state: 'none' as const, r: null };
  try { const r = await hisPassOn(locals.session.accountId, params.id); return r ? { state: 'ok' as const, r } : { state: 'none' as const, r: null }; } catch { return { state: 'down' as const, r: null }; }
};
export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    if (!locals.session) return fail(401, { ok: false, message: 'Not sent: you are signed out. Sign in, then answer again.' });
    const say = z.enum(['yes', 'no']).safeParse((await request.formData()).get('say'));
    if (!say.success || !Id.safeParse(params.id).success) return fail(400, { ok: false, message: 'Nothing was sent. Open this page again.' });
    try {
      const r = await answerPassOn(locals.session.accountId, params.id, say.data === 'yes');
      return r === 'ok' ? { ok: true, message: 'Saved.' } : fail(409, { ok: false, message: r === 'not_now' ? "Nothing was sent: men can't book that colleague right now. You can answer later, or say no." : 'Nothing was sent: this was closed before you answered.' });
    } catch { return fail(503, { ok: false, message: "MCSA didn't answer, so we can't say if your answer was saved. Open this page again to see." }); }
  }
};
