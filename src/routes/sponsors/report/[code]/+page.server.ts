import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { limited } from '$lib/server/ratelimit';
import { readReport, type Seen } from '$lib/server/sponsor-report';

// plain page: the app's own code is not loaded here
export const csr = false;
/** N75 (F368). Whoever holds the link: no account. Two checked totals two admins agreed on, never who. */
export const load: PageServerLoad = async ({ params, setHeaders, getClientAddress }) => {
  setHeaders({ 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' }); if (await limited(`sponsor-report:${getClientAddress()}`, 60, 60 * 60 * 1000)) throw error(429, 'Too many tries. Wait an hour.');
  let r: Seen | null = null, down = false; try { r = await readReport(params.code.slice(0, 80)); } catch { down = true; } return { r, down, code: params.code };
};
