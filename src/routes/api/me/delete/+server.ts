import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { requestDeletion, cancelDeletion, deletionGraceDays } from '$lib/server/rights';
import { refuseUnlessHim } from '$lib/server/confirm';

// s24 — request (or cancel, inside the grace period) deletion of everything.
// `confirm` must be the literal word so a stray request can never start a deletion.
const Body = z.union([z.object({ confirm: z.literal('DELETE'), passphrase: z.unknown().optional() }), z.object({ cancel: z.literal(true) })]);

export const POST: RequestHandler = async ({ request, locals, cookies }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if ('cancel' in parsed.data) {
    await cancelDeletion(locals.session.accountId);
    return json({ ok: true, cancelled: true });
  }
  const refused = await refuseUnlessHim(locals.session, parsed.data.passphrase); // SG3: his passphrase first; cancelling needs only the session
  if (refused) return refused;
  await requestDeletion(locals.session.accountId); // also revokes every session
  cookies.delete('mcsa_session', { path: '/' });
  return json({ ok: true, graceDays: deletionGraceDays(), helpUrl: '/help' });
};
