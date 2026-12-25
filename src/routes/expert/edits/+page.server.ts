import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { REASON, askForEdits, askable, myAsks } from '$lib/server/edit-asks';

// plain page: the app's own code is not loaded here
export const csr = false;
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');

/** PR-31 (F227). With ?post= he asks; below it, everything he asked before. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), id = url.searchParams.get('post'), base = { most: REASON, id, sent: url.searchParams.has('sent') };
  try {
    const asks = await myAsks(me.accountId), about = id && !asks.some((a) => a.post === id && a.state === 'waiting') ? await askable(me.accountId, id) : null;
    return { ...base, down: false, about, asks };
  } catch { return { ...base, down: true, about: null, asks: [] }; }
};
const Ask = z.object({ post: z.uuid(), reason: z.string().trim().min(1).max(REASON) });
const NO = { bad_request: `Write why, up to ${REASON} letters. Nothing was sent.`, post: "Nothing was sent: that post is gone, or you can't open it any more.", already: 'Nothing was sent: you asked about this post already.' };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = expert(locals), f = await request.formData(), reason = String(f.get('reason') ?? '').slice(0, 400), p = Ask.safeParse({ post: f.get('post') ?? '', reason });
    if (!p.success) return fail(400, { reason, message: NO.bad_request });
    let r; try { r = await askForEdits(me, p.data.post, p.data.reason); } catch { return fail(503, { reason, message: "MCSA didn't answer. Look at the list below before you try again." }); }
    if (r !== 'ok') return fail(r === 'bad_request' ? 400 : 409, { reason, message: NO[r] });
    throw redirect(303, '/expert/edits?sent');
  }
};
