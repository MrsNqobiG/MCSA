import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { staffSummary } from '$lib/server/staff-summary';

// L434 — counts and states for the in-phone staff shells. Fetch it when a staff screen opens; never poll it (data cost).
// Counts only: no handle, no words, no ids. Decisions and views stay on the native routes.
export const GET: RequestHandler = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const s = await staffSummary(locals.session);
  if (!s) return json({ ok: false, reason: 'not_staff' }, { status: 403 });
  return json({ ok: true, ...s });
};
