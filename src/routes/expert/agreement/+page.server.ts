import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireApplicant } from '$lib/server/authz';
import { AGREED_WORDS, AGREEMENT, agreementDue, signAgreement, signedAgreement } from '$lib/server/pro-agreement';
import { CREDENTIAL_KINDS, myStatus, submitForReview } from '$lib/server/experts';
import { limited } from '$lib/server/ratelimit';

/** N42 (F233). His own only. Signing and sending are two presses: he sees that it is signed before his file goes to a person. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireApplicant(locals), base = { agreement: AGREEMENT, wording: AGREED_WORDS };
  try {
    const [signed, now] = [await signedAgreement(me.accountId), await myStatus(me.accountId)], full = !!now?.hasProfile && now.attached.length === CREDENTIAL_KINDS.length;
    return { ...base, down: false, signed, next: now?.status === 'verified' ? 'desk' as const : now?.submittedAt && now.status === 'pending' ? 'sent' as const : full ? 'send' as const : 'papers' as const };
  } catch { return { ...base, down: true, signed: null, next: 'papers' as const }; }
};
const Form = z.object({ wording: z.string().max(64) });
export const actions: Actions = {
  sign: async ({ locals, request }) => {
    const me = requireApplicant(locals), p = Form.safeParse(Object.fromEntries(await request.formData()));
    if (await limited(`expert-sign:${me.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { message: 'Too many tries. Wait a while and try again. Nothing was signed.' });
    let ok; try { ok = p.success && (await signAgreement(me.accountId, p.data.wording)); } catch { return fail(503, { message: 'MCSA could not write that down. Nothing was signed. Try again.' }); }
    if (!ok) return fail(409, { message: 'These words changed while your page was open. Read them again. Nothing was signed.' });
    throw redirect(303, '/expert/agreement');
  },
  send: async ({ locals }) => {
    const me = requireApplicant(locals);
    if (await limited(`expert-submit:${me.accountId}`, 10, 60 * 60 * 1000)) return fail(429, { message: 'Too many tries. Wait a while and try again. Nothing was sent.' });
    try {
      if (await agreementDue(me.accountId)) return fail(409, { message: 'Sign first. Nothing was sent.' });
      const r = await submitForReview(me.accountId); if (!r.ok) return fail(409, { message: 'Something is missing in your file. Add your details and your three papers first. Nothing was sent.' });
    } catch { return fail(503, { message: 'MCSA could not send that. Open "Your check" to see if it went through.' }); }
    throw redirect(303, '/expert/check');
  }
};
