import type { RequestHandler } from './$types';
import { requireStaff } from '$lib/server/authz';
import { checkLog, toCsv } from '$lib/server/number-checks';

export const GET: RequestHandler = async ({ locals }) => {
  requireStaff(locals, ['admin'], 'admin role');
  return new Response(toCsv(await checkLog()), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="help-number-checks.csv"', 'cache-control': 'no-store' } });
};
