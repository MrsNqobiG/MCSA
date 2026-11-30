import { getSession } from './auth';
import { getPool } from './db';
import { auditEvent } from './audit';
import { ticketIdentity } from './crisis-consent';
import { log } from './log';

/**
 * L399 (operator 30 Nov via the supervisor: "do both"). A help request that arrived while the sign-in lookup itself was
 * failing has already been raised ANONYMOUSLY (help is never blocked). Here, in the background, the lookup is tried again
 * on a schedule; if it recovers, the consent rule every ticket follows decides (ticketIdentity: his standing Crisis-features
 * consent, or his in-the-moment Yes for this request), and only then is the ticket linked to him. Every outcome is
 * audited by ticket id only. Limitation, stated: the retries live in this process; if it stops first, the ticket stays
 * anonymous (it was already raised and broadcast, so no help is lost).
 */
let SCHEDULE_S = [1, 5, 15, 45, 120]; // PROPOSAL (operator to confirm), seconds after the ticket was raised
/** Tests only. */
export function _setLinkSchedule(s: number[]): void { SCHEDULE_S = s; }

type Want = { consented: boolean; askedNow: boolean; ref: string | null; askedAt: Date };
export function linkWhenKnown(ticketId: string, sessionCookie: string, want: Want): void {
  const started = Date.now();
  const attempt = async (i: number): Promise<void> => {
    let session;
    try { session = await getSession(sessionCookie); }
    catch { return next(i, 'lookup_failed'); }
    if (!session) { await auditEvent('system', 'ticket.link_abandoned', { ticketId, reason: 'signed_out' }); return; }
    const who = await ticketIdentity({ accountId: session.accountId, ...want });
    if (!who.ok) {
      if (who.reason === 'store_unavailable') return next(i, 'store_unavailable');
      await auditEvent('system', 'ticket.link_abandoned', { ticketId, reason: who.reason });
      return;
    }
    if (!who.raisedBy) { await auditEvent('system', 'ticket.link_abandoned', { ticketId, reason: 'consent_required' }); return; }
    const r = await getPool('clinical').query(`UPDATE clinical.crisis_tickets SET raised_by = $1 WHERE id = $2 AND raised_by IS NULL`, [who.raisedBy, ticketId]);
    await auditEvent(who.raisedBy, 'ticket.linked_late', { ticketId, afterSeconds: Math.round((Date.now() - started) / 1000), linked: (r.rowCount ?? 0) > 0 });
  };
  const next = async (i: number, why: string): Promise<void> => {
    if (i + 1 >= SCHEDULE_S.length) { await auditEvent('system', 'ticket.link_abandoned', { ticketId, reason: why }); return; }
    schedule(i + 1);
  };
  const schedule = (i: number) => {
    const t = setTimeout(() => { attempt(i).catch(() => { log.error('ticket_link_failed', {}); }); }, Math.max(0, SCHEDULE_S[i] * 1000 - (Date.now() - started)));
    t.unref?.();
  };
  schedule(0);
}
