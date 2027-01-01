import { error, redirect, fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { menteeShares, coSign, suggestTweak } from '$lib/server/grootman';
import { endedForSupporter } from '$lib/share-ended';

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
  return { handle: m.handle, shares: m.shares };
};

// L835: one answer for a goal he can't reach any more, whatever ended it
const over = () => fail(404, { message: endedForSupporter('goal') });
const reach = async (grootmanId: string, mentorshipId: string, shareId: string) => !!(await menteeShares(grootmanId, mentorshipId))?.shares.some((s) => s.shareId === shareId);
const CoSign = z.object({ shareId: z.string().uuid() });
const Tweak = z.object({ shareId: z.string().uuid(), line: z.string().min(1).max(300) });

export const actions: Actions = {
  cosign: async ({ locals, params, request }) => {
    if (!locals.session) throw redirect(303, '/signin');
    const parsed = CoSign.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return over();
    if (!(await reach(locals.session.accountId, params.id, parsed.data.shareId))) return over();
    const ok = await coSign(locals.session.accountId, parsed.data.shareId);
    return ok ? { message: 'Co-signed.' } : fail(400, { message: 'You have already co-signed this one.' });
  },
  tweak: async ({ locals, params, request }) => {
    if (!locals.session) throw redirect(303, '/signin');
    const parsed = Tweak.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Write one line to suggest.' });
    if (!(await reach(locals.session.accountId, params.id, parsed.data.shareId))) return over();
    const ok = await suggestTweak(locals.session.accountId, parsed.data.shareId, parsed.data.line);
    return ok ? { message: 'Your suggestion is saved. He decides.' } : over();
  }
};
