import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { reasonFor } from '$lib/server/shift-reason';
import { requireStaff } from '$lib/server/authz';
import { MODERATORS } from '$lib/server/reports';
import { openAsks } from '$lib/server/edit-asks';

// plain page: the app's own code is not loaded here
export const csr = false;
/** MD-16 (F227). Only who asked and when; the post and the reason open on the next page, where the read is written down. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
  const why = await reasonFor(me.accountId, 'edits', url); if (!why) throw redirect(303, '/moderate');
  const base = { why, did: url.searchParams.get('did') };
  try { return { ...base, asks: await openAsks() }; } catch { return { ...base, asks: null }; }
};
