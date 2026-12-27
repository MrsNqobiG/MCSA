import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { auditEvent } from '$lib/server/audit';
import { reportSubject } from '$lib/server/reports';
import { worryOpen } from '$lib/server/worried';

// plain page: the app's own code is not loaded here
export const csr = false;

/**
 * MD-14 — for a staff moderator, about the man in a report: is a worried flag open, yes or no. Its own page, so the reports queue
 * (/moderate) still touches nothing of the on-call side. No words, no sender, no outcome, and nothing he can do from here.
 */
export const load: PageServerLoad = async ({ locals, params }) => {
  const me = requireStaff(locals, ['moderator'], 'staff moderator role');
  const about = await reportSubject(params.report);
  if (about === undefined) throw error(404, 'No such report.');
  await auditEvent(me.accountId, 'moderate.worry_marker_viewed', { reportId: params.report });
  return { flag: about ? await worryOpen(about, me) : null };
};
