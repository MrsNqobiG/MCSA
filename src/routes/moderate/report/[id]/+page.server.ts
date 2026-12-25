import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MODERATORS } from '$lib/server/reports';
import { reportDetail } from '$lib/server/report-detail';
import { recordStaffRead } from '$lib/server/staff-read';
import { auditEvent } from '$lib/server/audit';

// plain page: the app's own code is not loaded here
export const csr = false;

/** MD-08, MD-15 (F169). A logged, justified view, as on /moderate: without a reason he goes there to give one. */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
  const why = (url.searchParams.get('why') ?? '').trim().slice(0, 200);
  if (!why) throw redirect(303, '/moderate');
  const back = `/moderate?why=${encodeURIComponent(why)}`;
  let got; try { got = await reportDetail(me, params.id); } catch { return { back, down: true, report: null }; }
  if (!got) return { back, down: false, report: null };
  // written down before anything is shown: no record, no page
  try {
    await auditEvent(me.accountId, 'moderate.report_opened', { reportId: got.report.id, reason: why });
    await recordStaffRead(me, got.subjects, 'report_review');
    if (got.reporter && got.report.reason) await recordStaffRead(me, [got.reporter], 'report_filed');
  } catch { return { back, down: true, report: null }; }
  return { back, down: false, report: got.report };
};
