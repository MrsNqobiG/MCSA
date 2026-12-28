import { error, redirect, fail } from '@sveltejs/kit';
import { z } from 'zod';
import { NOT_READ, NotReadable } from '$lib/server/crypto';
import { FMT_DATE_TIME } from '$lib/sa-time';
import type { Actions, PageServerLoad } from './$types';
import { menteeShares, coSign, suggestTweak } from '$lib/server/grootman';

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
  if (!UUID.test(params.id) || !UUID.test(params.shareId)) throw error(404, 'Not one of your men');
  const m = await menteeShares(locals.session.accountId, params.id);
  if (!m) throw error(404, 'Not one of your men');
  const share = m.shares.find((s) => s.shareId === params.shareId);
  if (!share) throw error(404, 'That Plan is no longer shared');
  return { handle: m.handle, share, since: share.titleLost ? FMT_DATE_TIME.format(new Date(share.createdAt)) : null };
};

const Tweak = z.object({ line: z.string().trim().min(1).max(300) });

const notReadable = (e: unknown) => { if (e instanceof NotReadable) return null; throw e; };

export const actions: Actions = {
  cosign: async ({ locals, params }) => {
    if (!locals.session) throw redirect(303, '/signin');
    if (!UUID.test(params.shareId)) return fail(400, { message: 'That Plan is no longer there.' });
    const ok = await coSign(locals.session.accountId, params.shareId).catch(notReadable);
    if (ok === null) return fail(409, { message: NOT_READ });
    return ok ? { message: 'Co-signed. He will see it.' } : fail(400, { message: "That Plan was already co-signed, or it is not one of your men's." });
  },
  tweak: async ({ locals, params, request }) => {
    if (!locals.session) throw redirect(303, '/signin');
    if (!UUID.test(params.shareId)) return fail(400, { message: 'That Plan is no longer there.' });
    const parsed = Tweak.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Write one line to suggest, under 300 characters.' });
    const ok = await suggestTweak(locals.session.accountId, params.shareId, parsed.data.line).catch(notReadable);
    if (ok === null) return fail(409, { line: parsed.data.line, message: NOT_READ });
    return ok ? { message: 'Your suggestion is saved. He decides.' } : fail(400, { message: "That Plan is not one of your men's." });
  }
};
