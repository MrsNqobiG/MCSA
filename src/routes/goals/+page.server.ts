import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions } from './$types';
import { STEP_MAX } from '$lib/plans.js';
import { shareGoal, stopSharing } from '$lib/server/grootman';
import { takeBackAsk } from '$lib/server/plan-backers';
import { canSeal } from '$lib/server/crypto';
import { limited } from '$lib/server/ratelimit';

/**
 * L433 — the goals live encrypted on his phone; only what he shares reaches the server, through these form actions. The page
 * itself carries nothing about him (its shares come from GET /api/cosign), because the phone keeps it for no signal.
 */
const Share = z.object({ title: z.string().min(1).max(300), step: z.string().min(1).max(STEP_MAX), days: z.coerce.number().int().min(0).max(100000), consented: z.literal('on') });
const Stop = z.object({ shareId: z.string().uuid() });

export const actions: Actions = {
  share: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: 'Sign in first to share a goal.' });
    const parsed = Share.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Tick the box to share, and keep the goal under 300 characters.' });
    if (await limited(`goal-share:${locals.session.accountId}`, 20, 10 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was sent. Try again in a few minutes.' });
    if (!canSeal()) return fail(503, { message: 'Not shared. Nothing can be shared now. The fault is on our side, not your signal. Your goal stays on this phone.' }); // L942: no field key here ⟦COPY-UNREVIEWED⟧
    const r = await shareGoal(locals.session.accountId, { title: parsed.data.title, step: parsed.data.step, daysShowedUp: parsed.data.days, consented: true });
    if (r.ok) return { message: 'Shared with your grootman. He can co-sign it.' };
    if (r.reason === 'no_grootman') return fail(409, { message: "You don't have a grootman set up yet. Nothing was shared." });
    return fail(400, { message: 'Could not share that. Nothing was sent.' });
  },
  stopShare: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: 'Sign in first.' });
    const parsed = Stop.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'That share is already gone.' });
    const { accountId } = locals.session, { shareId } = parsed.data;
    const ok = (await takeBackAsk(accountId, shareId)) || (await stopSharing(accountId, shareId)); // F12: a brother's copy or his grootman's
    return ok ? { message: 'Stopped sharing. The copy he had is deleted.' } : fail(404, { message: 'That share was not found.' });
  }
};
