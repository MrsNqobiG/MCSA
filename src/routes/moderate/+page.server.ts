import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { openReports, decideReport, MODERATORS } from '$lib/server/reports';
import { auditEvent } from '$lib/server/audit';

/**
 * The ENFORCEMENT queue (M6): reports men filed, in the operational store. Separate from the
 * distress queue (/review, clinical store) by construction — this page imports nothing clinical
 * and cannot see a distress disclosure (scripts/audit/two-queues.mjs). Server-side role check;
 * opening it is a logged, justified privileged view (NODE C1 pattern, as on /review).
 */
export const load: PageServerLoad = async ({ locals, url }) => {
  if (!locals.session || !MODERATORS.has(locals.session.role)) throw error(403, 'moderator role required');
  const why = (url.searchParams.get('why') ?? '').trim();
  if (!why) return { needsWhy: true, items: [] as Awaited<ReturnType<typeof openReports>> };
  await auditEvent(locals.session.accountId, 'moderate.queue_viewed', { reason: why.slice(0, 200) });
  return { needsWhy: false, items: await openReports() };
};

export const actions: Actions = {
  decide: async ({ locals, request }) => {
    if (!locals.session || !MODERATORS.has(locals.session.role)) throw error(403, 'moderator role required');
    const form = await request.formData();
    const id = String(form.get('id') ?? '');
    const decision = String(form.get('decision') ?? '');
    const note = String(form.get('note') ?? '');
    if (decision !== 'kept' && decision !== 'removed') return fail(400, { message: 'Keep or remove — nothing else exists here.' });
    const res = await decideReport({ accountId: locals.session.accountId, role: locals.session.role }, id, decision, note);
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 400, { message: res.reason === 'bad_request' ? 'A decision needs a note (up to 300 characters).' : 'That report is no longer open.' });
    return { decided: decision };
  }
};
