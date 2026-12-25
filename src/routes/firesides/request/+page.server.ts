import { fail } from '@sveltejs/kit';
import { readForm } from '$lib/server/forms';
import { requestFireside, changeRequest, myRequests } from '$lib/server/fireside-community';
import { limited } from '$lib/server/ratelimit';
import { schema } from './schema';
import type { Actions, PageServerLoad } from './$types';

// Batch 05 · N7 Start a Fireside (request) [B as button; flow P].
// Validates name (no diagnosis terms, Δ138), purpose and language at the boundary, then files the request through the
// existing requestFireside (L613) — the same store and audit write as POST /api/firesides/requests. Staff decide; a room
// moderator is assigned when approved (Δ077). Reviewed 19 Dec: Gemini's action saved nothing and still said "Sent".
export const load: PageServerLoad = async ({ locals, url }) => {
  const signedIn = Boolean(locals.session);
  const requests = locals.session ? await myRequests(locals.session.accountId).catch(() => null) : [];
  // F216 (N60): ?change=<id> opens the request staff sent back, with his own words in the boxes. The server says which one, never the address
  const id = url.searchParams.get('change'), change = (id && requests?.find((r) => r.id === id && r.status === 'changes')) || null;
  const form = await readForm(change && { name: change.name, purpose: change.purpose, language: change.language }, schema);
  return { form, signedIn, requests, change: change && { id: change.id, asked: change.reason }, gone: Boolean(id && requests && !change) };
};

export const actions: Actions = {
  default: async ({ request, locals, url }) => {
    const form = await readForm(request, schema);
    if (!form.valid) return fail(400, { form });
    if (!locals.session) return fail(401, { form, message: 'Sign in first to send a Fireside request. Nothing was sent.' });
    if (locals.session.role !== 'member') return fail(403, { form, message: 'Only members can request a Fireside. Nothing was sent.' });
    if (await limited(`fireside-request:${locals.session.accountId}`, 5, 24 * 60 * 60 * 1000)) {
      return fail(429, { form, message: 'Too many requests today. Nothing was sent; try again tomorrow.' });
    }
    const change = url.searchParams.get('change');
    const r = change ? await changeRequest(locals.session.accountId, change, form.data) : await requestFireside(locals.session.accountId, form.data);
    if (!r.ok) {
      const message = r.reason === 'too_many_open'
        ? 'You already have requests waiting. Nothing new was sent.'
        : r.reason === 'not_found' ? 'That request is not waiting for changes any more. Nothing was sent.'
        : r.reason === 'bad_name' ? 'That name was not accepted. Nothing was sent.' : 'That did not go through. Nothing was sent.';
      return fail(400, { form, message });
    }
    return { form, sent: true };
  }
};
