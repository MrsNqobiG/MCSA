// @ts-nocheck
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getPool } from '$lib/server/db';
import { claimTicket, sweepTimeouts } from '$lib/server/triage';
import { decryptField } from '$lib/server/crypto';
import { auditEvent } from '$lib/server/audit';

/**
 * E4 Expert dashboard (M1 slice: the Tier-1 claim view).
 * Server-side authorisation — UI hiding is never access control (CLAUDE.md §2).
 * Viewing a ticket's content is a justification checkpoint (NODE C1): the "why"
 * is required and logged; the list view shows metadata only, nothing decrypted.
 */
export const load = async ({ locals }: Parameters<PageServerLoad>[0]) => {
  if (!locals.session || locals.session.role !== 'expert') throw error(403, 'expert role required');
  await sweepTimeouts();
  const { rows } = await getPool('clinical').query(
    `SELECT id, created_at, source, severity_tier, status, timeout_at
       FROM clinical.crisis_tickets
      WHERE status IN ('open','broadcast','fallback')
      ORDER BY severity_tier NULLS LAST, created_at
      LIMIT 50`
  );
  return { tickets: rows.map((r) => ({ ...r, created_at: r.created_at.toISOString(), timeout_at: r.timeout_at?.toISOString() ?? null })) };
};

export const actions = {
  claim: async ({ locals, request }: import('./$types').RequestEvent) => {
    if (!locals.session || locals.session.role !== 'expert') throw error(403, 'expert role required');
    const form = await request.formData();
    const ticketId = String(form.get('ticketId') ?? '');
    if (!ticketId) return fail(400, { message: 'missing ticketId' });
    const won = await claimTicket(ticketId, locals.session.accountId);
    return { claimed: won, ticketId };
  },
  view: async ({ locals, request }: import('./$types').RequestEvent) => {
    if (!locals.session || locals.session.role !== 'expert') throw error(403, 'expert role required');
    const form = await request.formData();
    const ticketId = String(form.get('ticketId') ?? '');
    const why = String(form.get('why') ?? '').trim();
    if (!why) return fail(400, { message: 'A reason is required to view clinical content (justification checkpoint).' });
    const { rows } = await getPool('clinical').query(
      `SELECT content_enc, claimed_by FROM clinical.crisis_tickets WHERE id = $1`,
      [ticketId]
    );
    if (!rows.length) return fail(404, { message: 'no such ticket' });
    if (rows[0].claimed_by !== locals.session.accountId) return fail(403, { message: 'claim the ticket first' });
    await auditEvent(locals.session.accountId, 'clinical.decrypt', { ticketId, reason: why });
    await getPool('clinical').query(
      `INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'decrypted', $2)`,
      [ticketId, JSON.stringify({ by: locals.session.accountId })]
    );
    const content = rows[0].content_enc ? decryptField(rows[0].content_enc) : '(no text content)';
    return { viewed: ticketId, content };
  }
};
;null as any as Actions;