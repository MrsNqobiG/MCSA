import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { pendingExperts, decideVerification } from '$lib/server/experts';
import { auditEvent } from '$lib/server/audit';
import { recordStaffRead } from '$lib/server/staff-read';

/**
 * Human verification of experts (M3.3). Moderator | admin, server-side; opening the queue is a
 * logged, justified privileged view (NODE C1 pattern, as on /review and /moderate) because it
 * shows registration numbers and documents. Verify / Decline is a PERSON's decision with a note,
 * recorded in operational.verification_decisions; it never deletes a credential (SC5).
 */
const STAFF = ['moderator', 'admin'] as const;

export const load: PageServerLoad = async ({ locals, url }) => {
  const me = requireStaff(locals, STAFF, 'verification staff role');
  const why = (url.searchParams.get('why') ?? '').trim();
  if (!why) return { needsWhy: true, items: [] as Awaited<ReturnType<typeof pendingExperts>> };
  await auditEvent(me.accountId, 'verify.queue_viewed', { reason: why.slice(0, 200) });
  const items = await pendingExperts();
  await recordStaffRead(me, items.map((i) => i.accountId as string), 'expert_file'); // L350: each waiting expert sees this read (N33)
  return { needsWhy: false, items: items.map((i) => ({ ...i, submittedAt: i.submittedAt ? new Date(i.submittedAt).toISOString() : null, documents: i.documents.map((d) => ({ ...d, uploaded_at: new Date(d.uploaded_at).toISOString() })) })) };
};

export const actions: Actions = {
  decide: async ({ locals, request }) => {
    const me = requireStaff(locals, STAFF, 'verification staff role');
    const form = await request.formData();
    const accountId = String(form.get('accountId') ?? '');
    const decision = String(form.get('decision') ?? '');
    const note = String(form.get('note') ?? '').trim();
    if (!/^[0-9a-f-]{36}$/i.test(accountId) || !['verified', 'declined'].includes(decision)) return fail(400, { message: 'Bad request.' });
    if (!note) return fail(400, { message: 'A note is required — it is logged with your decision.' });
    const res = await decideVerification({ accountId: me.accountId, role: me.role }, accountId, decision as 'verified' | 'declined', note);
    if (!res.ok) return fail(400, { message: res.reason === 'not_expert' ? 'That account is not an expert account.' : 'Could not record the decision.' });
    return { decided: decision };
  }
};
