import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { closeUnreachable, unreachableTickets, unreachableCount } from '$lib/server/triage';
import { auditEvent } from '$lib/server/audit';

/**
 * L402 (operator 6 Dec: "Admin, with a typed reason"; 8 Dec: "Only after the alerts ran out"). Help requests that name
 * no account give nobody a way to reply in the app (triage.ts closeUnreachable says who sends them and when one may be
 * closed). An admin sees them here, never their words: id, age, tier, state, and whether it may be closed now. Closing
 * one as "not reachable" takes a typed reason and a second confirming tap; the reason is kept encrypted in the clinical
 * store, the audit log gets the event and the id only.
 * Server-side role check on load and on the action (the staff gate also refuses everyone else first).
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const Body = z.object({ ticketId: z.string().regex(UUID), reason: z.string().max(2000), confirmed: z.enum(['yes']).optional() });

const PAGE_SIZE = 50;

export const load: PageServerLoad = async ({ locals, setHeaders, url }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  // L402 gate 7: paged with the total shown (never cut off silently); a page out of range shows the last real page
  const total = await unreachableCount();
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const asked = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
  const page = Number.isFinite(asked) ? Math.min(Math.max(asked, 1), pages) : 1;
  const tickets = await unreachableTickets(PAGE_SIZE, (page - 1) * PAGE_SIZE);
  // an admin reading crisis-ticket records (ids, times, tiers, states; never words) is recorded, counts only
  await auditEvent(me.accountId, 'admin.unreachable_list_viewed', { page, shown: tickets.length, total });
  return { tickets, total, page, pages };
};

export const actions: Actions = {
  close: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const form = await request.formData();
    const parsed = Body.safeParse({ ticketId: form.get('ticketId'), reason: form.get('reason') ?? '', confirmed: form.get('confirmed') ?? undefined });
    if (!parsed.success) return fail(400, { error: 'not_found', ticketId: '' });
    const { ticketId, reason, confirmed } = parsed.data;
    if (confirmed !== 'yes') {
      // the first tap only asks: closing is final
      const r = reason.trim();
      if (r.length < 10 || r.length > 300) return fail(400, { error: 'bad_reason', ticketId });
      return { confirm: { ticketId, reason: r } };
    }
    const res = await closeUnreachable(ticketId, me.accountId, reason);
    if (!res.ok) return fail(409, { error: res.reason, ticketId });
    return { closed: ticketId };
  }
};
