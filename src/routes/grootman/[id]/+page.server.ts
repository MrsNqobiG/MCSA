import { error, redirect, fail } from '@sveltejs/kit';
import { z } from 'zod';
import { NOT_READ, NotReadable } from '$lib/server/crypto';
import { FMT_DATE_TIME } from '$lib/sa-time';
import type { Actions, PageServerLoad } from './$types';
import { menteeShares, coSign, suggestTweak } from '$lib/server/grootman';

/**
 * L433 — a grootman co-signs one man's shared goals, or suggests one line. He can never edit or block a goal. The
 * mentorship in the URL must be his (menteeShares returns null otherwise → 404). Co-signing and suggesting are the only
 * writes; both are authorised by the mentorship, server-side.
 */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin');
  setHeaders({ 'cache-control': 'no-store' });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.id)) throw error(404, 'Not one of your men');
  const m = await menteeShares(locals.session.accountId, params.id);
  if (!m) throw error(404, 'Not one of your men');
  return { handle: m.handle, shares: m.shares.map((s) => ({ ...s, since: s.titleLost ? FMT_DATE_TIME.format(new Date(s.createdAt)) : null })) };
};

const CoSign = z.object({ shareId: z.string().uuid() });
const Tweak = z.object({ shareId: z.string().uuid(), line: z.string().min(1).max(300) });

const notReadable = (e: unknown) => { if (e instanceof NotReadable) return null; throw e; };

export const actions: Actions = {
  cosign: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, '/signin');
    const parsed = CoSign.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'That goal is no longer there.' });
    const ok = await coSign(locals.session.accountId, parsed.data.shareId).catch(notReadable);
    if (ok === null) return fail(409, { message: NOT_READ });
    return ok ? { message: 'Co-signed.' } : fail(400, { message: 'That goal was already co-signed, or it is not one of your men\'s.' });
  },
  tweak: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, '/signin');
    const parsed = Tweak.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Write one line to suggest.' });
    const ok = await suggestTweak(locals.session.accountId, parsed.data.shareId, parsed.data.line).catch(notReadable);
    if (ok === null) return fail(409, { shareId: parsed.data.shareId, line: parsed.data.line, message: NOT_READ });
    return ok ? { message: 'Your suggestion is saved. He decides.' } : fail(400, { message: 'That goal is not one of your men\'s.' });
  }
};
