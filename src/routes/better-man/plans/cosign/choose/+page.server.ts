import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions } from './$types';
import { shareGoal } from '$lib/server/grootman';
import { askBrother } from '$lib/server/plan-backers';
import { limited } from '$lib/server/ratelimit';
import grootman from '../../../../../../config/grootman.v0.json';
import { planIdOf, PLANS_COPY, STEP_MAX } from '$lib/plans.js';

/**
 * Batch 12 part 2 · N116 Choose a co-signer. The send is the existing, consent-recorded grootman share (L433,
 * $lib/server/grootman shareGoal): the same fields and the same recorded wording as /goals. F12: or a brother
 * from his crew ($lib/server/plan-backers askBrother). Sharing is asked here, once.
 */
const Share = z.object({ title: z.string().min(1).max(300), step: z.string().min(1).max(STEP_MAX), days: z.coerce.number().int().min(0).max(100000), consented: z.literal('on'), /** F500: the words he said yes to. An ask that waited on his phone is refused if they have changed since */ words: z.string().max(2000).optional() });
const MOVED = 'The words you said yes to have changed. Nothing was sent. Read them again and send it once more.';

const Ask = Share.extend({ ref: z.uuid(), to: z.string().trim().min(3).max(24) });
const NO = {
  empty: 'That Plan has no name or step. Nothing was sent.',
  not_allowed: "You can't ask him right now. Nothing was sent. Pick someone else.",
  already_asked: 'You have already asked someone about this Plan. Nothing more was sent.',
  passed: 'He passed on this Plan. Nothing was sent. Pick someone else.',
  too_many: 'You have ten requests waiting. Take one back under Plans to back first. Nothing was sent.'
} as const;

export const actions: Actions = {
  brother: async ({ locals, request, url }) => {
    if (!locals.session) return fail(401, { message: 'Sign in first to ask a brother to co-sign.' });
    if (locals.session.role !== 'member') return fail(403, { message: 'Co-signing is for members. Nothing was sent.' });
    const plan = planIdOf(url.searchParams.get('plan'));
    const p = Ask.safeParse(Object.fromEntries(await request.formData()));
    if (plan === null || !p.success) return fail(400, { message: 'Pick a brother and tick the box to share. Nothing was sent.' });
    if (p.data.words && p.data.words !== PLANS_COPY.cosign.brother.version) return fail(409, { message: MOVED });
    if (await limited(`cosign-ask:${locals.session.accountId}`, 20, 10 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was sent. Try again in a few minutes.' });
    let r;
    try { r = await askBrother(locals.session.accountId, p.data); }
    catch { return fail(503, { message: 'MCSA could not save that. Your Plan carries on. Try again.' }); }
    if (!r.ok) return fail(409, { message: NO[r.reason] });
    throw redirect(303, `/better-man/plans/cosign/sent?plan=${plan}`);
  },
  share: async ({ locals, request, url }) => {
    if (!locals.session) return fail(401, { message: 'Sign in first to ask your grootman to co-sign.' });
    const plan = planIdOf(url.searchParams.get('plan'));
    if (plan === null) return fail(400, { message: 'That Plan was not found. Nothing was sent.' });
    const parsed = Share.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Tick the box to share. Nothing was sent.' });
    if (parsed.data.words && parsed.data.words !== grootman.consent.wording) return fail(409, { message: MOVED });
    if (await limited(`goal-share:${locals.session.accountId}`, 20, 10 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was sent. Try again in a few minutes.' });
    let r;
    try {
      r = await shareGoal(locals.session.accountId, { title: parsed.data.title, step: parsed.data.step, daysShowedUp: parsed.data.days, consented: true });
    } catch {
      return fail(503, { message: 'No connection to the server, so nothing was sent. Your Plan carries on.' });
    }
    if (r.ok) throw redirect(303, `/better-man/plans/cosign/sent?plan=${plan}`);
    if (r.reason === 'passed') return fail(409, { message: 'Your grootman passed on this goal. Nothing was sent. Pick someone else.' });
    if (r.reason === 'no_grootman') return fail(409, { message: "You don't have a grootman yet. Nothing was sent." });
    return fail(400, { message: 'Could not send that. Nothing was sent.' });
  }
};
