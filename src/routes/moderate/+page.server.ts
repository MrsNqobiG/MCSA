import { fail } from '@sveltejs/kit';
import { requireStaff } from '$lib/server/authz';
import type { Actions, PageServerLoad } from './$types';
import { openReports, decideReport, MODERATORS } from '$lib/server/reports';
import { openRallyRequests, decideRally, wordsInReview, reviewWord } from '$lib/server/rally';
import { auditEvent } from '$lib/server/audit';

/**
 * The ENFORCEMENT queue (M6): reports men filed, in the operational store. Separate from the
 * distress queue (/review, clinical store) by construction — this page imports nothing clinical
 * and cannot see a distress disclosure (scripts/audit/two-queues.mjs). Server-side role check;
 * opening it is a logged, justified privileged view (NODE C1 pattern, as on /review).
 */
export const load: PageServerLoad = async ({ locals, url }) => {
  const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
  const why = (url.searchParams.get('why') ?? '').trim();
  if (!why) return { needsWhy: true, items: [] as Awaited<ReturnType<typeof openReports>>, rallies: [] as Awaited<ReturnType<typeof openRallyRequests>>, words: [] as Awaited<ReturnType<typeof wordsInReview>> };
  await auditEvent(me.accountId, 'moderate.queue_viewed', { reason: why.slice(0, 200) });
  // M5.3: rally requests and peers' words in review sit beside the reports — a person decides each
  const [items, rallies, words] = await Promise.all([openReports(), openRallyRequests(), wordsInReview()]);
  return { needsWhy: false, items, rallies: rallies.map((r) => ({ ...r, createdAt: new Date(r.createdAt).toISOString() })), words: words.map((w) => ({ ...w, createdAt: new Date(w.createdAt).toISOString() })) };
};

export const actions: Actions = {
  rally: async ({ locals, request }) => {
    const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
    const form = await request.formData();
    const postId = String(form.get('postId') ?? '');
    const decision = String(form.get('decision') ?? '');
    if (decision !== 'opened' && decision !== 'declined') return fail(400, { message: 'Open words or keep it to stickers — nothing else exists here.' });
    const res = await decideRally({ accountId: me.accountId, role: me.role }, postId, decision);
    if (!res.ok) return fail(400, { message: 'That rally request was already decided.' });
    return { rally: decision };
  },
  word: async ({ locals, request }) => {
    const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
    const form = await request.formData();
    const res = await reviewWord({ accountId: me.accountId, role: me.role }, String(form.get('id') ?? ''));
    if (!res.ok) return fail(400, { message: 'That word was already shown.' });
    return { word: 'shown' };
  },
  decide: async ({ locals, request }) => {
    const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
    const form = await request.formData();
    const id = String(form.get('id') ?? '');
    const decision = String(form.get('decision') ?? '');
    const note = String(form.get('note') ?? '');
    if (decision !== 'kept' && decision !== 'removed') return fail(400, { message: 'Keep or remove — nothing else exists here.' });
    const res = await decideReport({ accountId: me.accountId, role: me.role }, id, decision, note);
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 400, { message: res.reason === 'bad_request' ? 'A decision needs a note (up to 300 characters).' : 'That report is no longer open.' });
    return { decided: decision };
  }
};
