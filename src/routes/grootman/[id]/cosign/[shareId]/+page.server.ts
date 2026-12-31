import { error, redirect, fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { menteeShares, coSign, suggestTweak } from '$lib/server/grootman';
import { endedForSupporter } from '$lib/share-ended';

/**
 * Batch 12 part 2 · N117 Co-sign request (co-signer's view). One shared Plan, seen by the grootman who walks beside this
 * man (L433 server, authorised by the mentorship: menteeShares returns null unless the mentorship is HIS → 404). He sees
 * only what the man chose to share (title, step, days showed up), can co-sign or suggest one line, and can never change
 * or stop the Plan. The same two writes as /grootman/[id]; no decline exists on the server (the page says so).
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin');
  setHeaders({ 'cache-control': 'no-store' });
  const found = await his(locals.session.accountId, params);
  if (!found) throw error(404, endedForSupporter('goal')); // L835: one answer, whether he took it back, is leaving, or it never was this man's
  return found;
};
async function his(grootmanId: string, p: { id: string; shareId: string }) {
  if (!UUID.test(p.id) || !UUID.test(p.shareId)) return null;
  const m = await menteeShares(grootmanId, p.id);
  const share = m?.shares.find((s) => s.shareId === p.shareId);
  return m && share ? { handle: m.handle, share } : null;
}
const over = () => fail(404, { message: endedForSupporter('goal') });

const Tweak = z.object({ line: z.string().trim().min(1).max(300) });

export const actions: Actions = {
  cosign: async ({ locals, params }) => {
    if (!locals.session) throw redirect(303, '/signin');
    if (!(await his(locals.session.accountId, params))) return over();
    const ok = await coSign(locals.session.accountId, params.shareId);
    return ok ? { message: 'Co-signed. He will see it.' } : fail(400, { message: 'You have already co-signed this one.' });
  },
  tweak: async ({ locals, params, request }) => {
    if (!locals.session) throw redirect(303, '/signin');
    if (!(await his(locals.session.accountId, params))) return over();
    const parsed = Tweak.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Write one line to suggest, under 300 characters.' });
    const ok = await suggestTweak(locals.session.accountId, params.shareId, parsed.data.line);
    return ok ? { message: 'Your suggestion is saved. He decides.' } : over();
  }
};
