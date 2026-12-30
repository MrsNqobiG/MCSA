import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { limited } from '$lib/server/ratelimit';
import type { Actions, PageServerLoad } from './$types';
import { requireApplicant } from '$lib/server/authz';
import { PRO_NOTICE, PRO_WORDING, noticeRead, readNotice } from '$lib/server/staff-notice';

// plain page: the app's own code is not loaded here
export const csr = false;

/** PR-01 (F232). The same words as in the app, to read again at any time. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireApplicant(locals), base = { notice: PRO_NOTICE, wording: PRO_WORDING };
  try { return { ...base, down: false, read: await noticeRead(me.accountId, 'pro') }; } catch { return { ...base, down: true, read: null }; }
};
const Form = z.object({ wording: z.string().max(64) });
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = requireApplicant(locals), p = Form.safeParse(Object.fromEntries(await request.formData()));
    if (await limited(`expert-notice:${me.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { message: 'Too many tries. Nothing was written down. Try again in an hour.' });
    let ok; try { ok = p.success && (await readNotice(me.accountId, p.data.wording, 'pro')); } catch { return fail(503, { message: 'MCSA could not write that down. Nothing changed. Try again.' }); }
    if (!ok) return fail(409, { message: 'These words changed while your page was open. Read them again. Nothing was written down.' });
    throw redirect(303, '/expert/notice');
  }
};
