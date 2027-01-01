import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { pendingExperts, pendingExpertCount, decideVerification, revealRegistration, type VerifyDecision } from '$lib/server/experts';
import { namesWaiting } from '$lib/server/pro-name';
import { recordQueueView } from '$lib/server/verify-log';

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
  const names = await namesWaiting().catch(() => 0);
  if (!why) return { needsWhy: true, names, why: '', more: 0, items: [] as Awaited<ReturnType<typeof pendingExperts>> };
  const [items, all] = await Promise.all([pendingExperts(me.accountId), pendingExpertCount()]);
  // L362 review, L363, L365 (security review F3): every render of the queue is a read of each expert on it, always
  // logged; the opening entry is skipped only after a successful reveal (marked server-side by the action) by a verifier
  // who opened the queue in the last ten minutes. Never decided by the address or the method.
  await recordQueueView(me, why, items.map((i) => i.accountId as string), { afterReveal: locals.verifyRevealed === true });
  return { needsWhy: false, names, why, more: Math.max(0, all - items.length), items: items.map((i) => ({ ...i, submittedAt: i.submittedAt ? new Date(i.submittedAt).toISOString() : null, documents: i.documents.map((d) => ({ ...d, uploaded_at: new Date(d.uploaded_at).toISOString() })) })) };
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
      lockdown: 'Reading numbers is paused for every staff account: a security lockdown. Two admins review it.',
      unavailable: 'Numbers cannot be shown right now: the record of who read what is not reachable. Try again in a few minutes.'
    }[res.reason];
    return fail(res.reason === 'not_found' ? 404 : res.reason === 'reason_required' ? 400 : res.reason === 'unavailable' ? 503 : 403, { message });
  },
  decide: async ({ locals, request }) => {
    const me = requireStaff(locals, STAFF, 'verification staff role');
    const form = await request.formData();
    const accountId = String(form.get('accountId') ?? '');
    const decision = String(form.get('decision') ?? '');
    const note = String(form.get('note') ?? '').trim();
    if (!/^[0-9a-f-]{36}$/i.test(accountId) || !['verified', 'declined', 'more_info'].includes(decision)) return fail(400, { message: 'Bad request.' });
    if (!note) return fail(400, { message: 'A note is required — it is logged with your decision.' });
    const res = await decideVerification({ accountId: me.accountId, role: me.role }, accountId, decision as VerifyDecision, note, String(form.get('seen') ?? ''), String(form.get('toHim') ?? ''));
    if (!res.ok && res.reason === 'words_required') return fail(400, { message: 'Write him what is missing, or why it is a no. He reads it. Nothing was decided.' });
    if (!res.ok && res.reason === 'gone') return fail(409, { message: 'He is not waiting for an answer any more. Someone may have decided already. Nothing changed.' });
    if (!res.ok && res.reason === 'own_decision') return fail(409, { message: 'You said no the first time, so somebody else answers his second look. Nothing changed.' });
    if (!res.ok && res.reason === 'changed') return fail(409, { message: 'He changed his details or a document after you opened this list. Nothing was decided. Check them again below, then decide.' });
    if (!res.ok) return fail(400, { message: res.reason === 'not_expert' ? 'That account is not an expert account.' : 'Could not record the decision.' });
    return { decided: decision };
  }
};
