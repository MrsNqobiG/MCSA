import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { shareGoal, stopSharing } from '$lib/server/grootman';

/**
 * L433 — the goals themselves live encrypted on his phone (client-side). Sharing and stopping are form actions.
 * L436 (privacy defect): this page is KEPT by the service worker for a cold open with no signal, so it must be the same
 * page for everyone. The load returns nothing about him; his shares come from GET /api/goals/shares (no-store) after
 * the page opens. Guard: tests/tier1/goals-privacy.test.ts (signed-in load equals signed-out load).
 */
export const load: PageServerLoad = async ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  return {};
};

const Share = z.object({ title: z.string().min(1).max(300), step: z.string().min(1).max(300), days: z.coerce.number().int().min(0).max(100000), consented: z.literal('on') });
const Stop = z.object({ shareId: z.string().uuid() });

const COULD_NOT_CHECK = "Sorry, our server couldn't check who you are just now. Nothing changed. Try again in a moment."; // ⟦COPY-UNREVIEWED⟧

export const actions: Actions = {
  share: async ({ locals, request }) => {
    if (!locals.session && locals.sessionError) return fail(503, { message: COULD_NOT_CHECK }); // L651: a failed lookup is not "signed out"
    if (!locals.session) return fail(401, { message: 'Sign in first to share a goal.' });
    const parsed = Share.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Tick the box to share, and keep the goal under 300 characters.' });
    let r: Awaited<ReturnType<typeof shareGoal>>;
    try { r = await shareGoal(locals.session.accountId, { title: parsed.data.title, step: parsed.data.step, daysShowedUp: parsed.data.days, consented: true }); }
    catch { return fail(503, { message: "Sorry, our server couldn't save that. Nothing was shared." }); }
    // ⟦COPY-UNREVIEWED⟧ the two L402 gate 8 lines below
    if (r.ok && r.stale) return fail(409, { message: 'You shared this goal with a grootman you no longer have. Stop that share below, then share it again.' });
    if (r.ok) return { message: 'Shared with your grootman. He can co-sign it.' };
    if (r.reason === 'no_grootman') return fail(409, { message: "You don't have a grootman set up yet. Nothing was shared." });
    if (r.reason === 'deleting') return fail(409, { message: 'You asked us to delete your data, so nothing new is shared. Nothing was sent.' });
    return fail(400, { message: 'Could not share that. Nothing was sent.' });
  },
  stopShare: async ({ locals, request }) => {
    if (!locals.session && locals.sessionError) return fail(503, { message: COULD_NOT_CHECK });
    if (!locals.session) return fail(401, { message: 'Sign in first.' });
    const parsed = Stop.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'That share is already gone.' });
    let ok: boolean;
    try { ok = await stopSharing(locals.session.accountId, parsed.data.shareId); }
    catch { return fail(503, { message: "Sorry, our server couldn't do that. Nothing changed: it is still shared." }); }
    return ok ? { message: 'Stopped sharing. The shared copy is deleted.' } : fail(404, { message: 'That share was not found.' });
  }
};
