import { linkupsOff } from '$lib/server/crew-linkups';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { requestDeletion, cancelDeletion, deletesOn, deletionGraceDays } from '$lib/server/rights';
import { BYE_COOKIE, goodbyeTicket, whatHeGave } from '$lib/server/goodbye';
import { log } from '$lib/server/log';
import { refuseUnlessHim } from '$lib/server/confirm';

// s24 — request (or cancel, inside the grace period) deletion of everything.
// `confirm` must be the literal word so a stray request can never start a deletion.
const Body = z.union([z.object({ confirm: z.literal('DELETE'), ref: z.string().regex(/^[\w-]{32}$/).optional(), as: z.string().max(64).optional(), passphrase: z.unknown().optional() }), z.object({ cancel: z.literal(true) })]);

/** F34: the day it will be gone, or null when nothing is planned */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const at = await deletesOn(locals.session.accountId);
  return json({ ok: true, staff: locals.session.role !== 'member', deletesOn: at, overdue: at !== null && Date.parse(at.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')) < Date.now() }, { headers: { 'cache-control': 'no-store' } });
};

export const POST: RequestHandler = async ({ request, locals, cookies }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if ('cancel' in parsed.data) {
    if (!(await cancelDeletion(locals.session.accountId))) return json({ ok: false, reason: 'too_late' }, { status: 409 });
    const off = await linkupsOff(locals.session.accountId).catch(() => 0); // his account stays whatever this says
    return json({ ok: true, cancelled: true, linkupsOff: off });
  }
  if (parsed.data.as && parsed.data.as.toLowerCase() !== locals.session.handle.toLowerCase()) return json({ ok: false, reason: 'other_man' }, { status: 409 }); // F37: a page left open by the last man
  const refused = await refuseUnlessHim(locals.session, parsed.data.passphrase); // SG3: his passphrase first; cancelling needs only the session
  if (refused) return refused;
  await requestDeletion(locals.session.accountId, parsed.data.ref); // also revokes every session
  cookies.delete('mcsa_session', { path: '/' }); cookies.delete('mcsa_here', { path: '/' }); // F310
  // F34 (N104): for his goodbye page only, after the deletion is recorded, and never more than a second of his time
  const made = Promise.all([goodbyeTicket(), whatHeGave(locals.session.accountId)]).then(([ticket, gave]) => ({ ticket, gave }), () => { log.error('goodbye_failed', {}); return null; });
  let late: ReturnType<typeof setTimeout> | undefined;
  const bye = await Promise.race([made, new Promise<null>((done) => { late = setTimeout(done, 1000, null); })]);
  clearTimeout(late);
  if (bye) cookies.set(BYE_COOKIE, `${bye.ticket}.${bye.gave.join('-')}`, { path: '/goodbye', httpOnly: true, secure: true, sameSite: 'strict', maxAge: 600 });
  return json({ ok: true, graceDays: deletionGraceDays(), helpUrl: '/help' });
};
