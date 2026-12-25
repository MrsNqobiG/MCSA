import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isGrootman, myRoleLog, rulesRead } from '$lib/server/grootman-rules';

/** GM-31 What's recorded about me (F158). The session decides whose; nothing in the address can name another man. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/record');
  setHeaders({ 'cache-control': 'no-store' });
  const me = locals.session.accountId, b = url.searchParams.get('before'), before = b && /^\d{1,18}$/.test(b) ? b : null;
  const his = await isGrootman(me), read = his ? await rulesRead(me) : null;
  if (!his) return { his, read, failed: false, lines: [], older: null, paged: false };
  try { return { his, read, failed: false, ...(await myRoleLog(me, before)), paged: !!before }; }
  catch { return { his, read, failed: true, lines: [], older: null, paged: !!before }; } // said as such, never shown as an empty log
};
