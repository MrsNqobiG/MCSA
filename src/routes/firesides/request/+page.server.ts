import { fail } from '@sveltejs/kit';
import { readForm } from '$lib/server/forms';
import { requestFireside, myRequests } from '$lib/server/fireside-community';
import { limited } from '$lib/server/ratelimit';
import { isLeaving } from '$lib/server/post-access';
import { LEAVING } from '$lib/leaving-words';
import { schema } from './schema';
import type { Actions, PageServerLoad } from './$types';

// Batch 05 · N7 Start a Fireside (request) [B as button; flow P].
// Validates name (no diagnosis terms, Δ138), purpose and language at the boundary, then files the request through the
// existing requestFireside (L613) — the same store and audit write as POST /api/firesides/requests. Staff decide; a room
// moderator is assigned when approved (Δ077). Reviewed 19 Dec: Gemini's action saved nothing and still said "Sent".
export const load: PageServerLoad = async ({ locals, url }) => {
  const signedIn = Boolean(locals.session);
  const requests = locals.session ? await myRequests(locals.session.accountId).catch(() => null) : [];
  const form = await readForm(null, schema), id = url.searchParams.get('again'), old = requests?.find((r) => r.id === id && r.status === 'changes'); // only his own, and only one staff asked about
  if (old) Object.assign(form.data, { name: old.name, purpose: old.purpose, language: old.language, again: old.id });
  return { form, signedIn, requests, note: old?.reason ?? null };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const form = await readForm(request, schema);
    if (!form.valid) return fail(400, { form });
    if (!locals.session) return fail(401, { form, message: 'Sign in first to send a Fireside request. Nothing was sent.' });
    if (locals.session.role !== 'member') return fail(403, { form, message: 'Only members can request a Fireside. Nothing was sent.' });
    if (await limited(`fireside-request:${locals.session.accountId}`, 5, 24 * 60 * 60 * 1000)) {
      return fail(429, { form, message: 'Too many requests today. Nothing was sent; try again tomorrow.' });
    }
    if (await isLeaving(locals.session.accountId)) return fail(409, { form, message: LEAVING }); // L837
    const r = await requestFireside(locals.session.accountId, form.data);
    if (!r.ok) {
      const message = r.reason === 'too_many_open'
        ? 'You already have requests waiting. Nothing new was sent.'
        : r.reason === 'not_found' ? 'That request isn’t waiting for a change any more. Nothing was sent.'
        : r.reason === 'bad_name' ? 'That name was not accepted. Nothing was sent.' : 'That did not go through. Nothing was sent.';
      return fail(400, { form, message });
    }
    return { form, sent: true };
  }
};
