import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { pendingExperts, decideVerification, revealRegistration } from '$lib/server/experts';
import { auditEvent } from '$lib/server/audit';
import { recordStaffRead } from '$lib/server/staff-read';

/**
 * Human verification of experts (M3.3). Moderator | admin, server-side; opening the queue is a
 * logged, justified privileged view (NODE C1 pattern, as on /review and /moderate) because it
 * shows registration numbers and documents. Verify / Decline is a PERSON's decision with a note,
 * recorded in operational.verification_decisions; it never deletes a credential (SC5).
 */
const STAFF = ['moderator', 'admin'] as const;
// L362: one registration number at a time, through the decryption guard, logged with the queue's own reason
const Reveal = z.object({ accountId: z.string().uuid(), why: z.string().max(200) });

export const load: PageServerLoad = async ({ locals, url }) => {
  const me = requireStaff(locals, STAFF, 'verification staff role');
  const why = (url.searchParams.get('why') ?? '').trim().slice(0, 200);
  if (!why) return { needsWhy: true, why: '', items: [] as Awaited<ReturnType<typeof pendingExperts>> };
  const items = await pendingExperts();
  // L362 review: the page re-rendered after a reveal is the same view, not a new opening of the queue — logged once.
  // Security review fixes (L363): never decided by the address or the method. Only a reveal that SUCCEEDED in this same
  // request (marked server-side by the action, and itself logged as registration.decrypt) skips the view entry. A GET,
  // a failed reveal, the decide action, or a POST to any other action is a logged opening of the queue.
  if (!locals.verifyRevealed) {
    await auditEvent(me.accountId, 'verify.queue_viewed', { reason: why });
    await recordStaffRead(me, items.map((i) => i.accountId as string), 'expert_file'); // L350: each waiting expert sees this read (N33)
  }
  return { needsWhy: false, why, items: items.map((i) => ({ ...i, submittedAt: i.submittedAt ? new Date(i.submittedAt).toISOString() : null, documents: i.documents.map((d) => ({ ...d, uploaded_at: new Date(d.uploaded_at).toISOString() })) })) };
};

export const actions: Actions = {
  reveal: async ({ locals, request }) => {
    const me = requireStaff(locals, STAFF, 'verification staff role');
    const parsed = Reveal.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Open the queue with a reason first; the reason is logged with each number you reveal.' });
    const res = await revealRegistration({ accountId: me.accountId, role: me.role }, parsed.data.accountId, parsed.data.why);
    if (res.ok) {
      locals.verifyRevealed = true; // server-side, this request only: the page re-rendered after it is not a new view
      return { revealed: { accountId: parsed.data.accountId, registration: res.registration } };
    }
    // ⟦COPY-UNREVIEWED⟧
    const message = {
      forbidden: 'Only verification staff can see a registration number.',
      reason_required: 'Open the queue with a reason first; the reason is logged with each number you reveal.',
      not_found: 'That expert is no longer waiting for review, or gave no registration number.',
      held: 'Your reads are held for review: many numbers or help requests were read from this account in a short time. An admin reviews it.',
      lockdown: 'Reading numbers is paused for every staff account: a security lockdown. Two admins review it.'
    }[res.reason];
    return fail(res.reason === 'not_found' ? 404 : res.reason === 'reason_required' ? 400 : 403, { message });
  },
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
