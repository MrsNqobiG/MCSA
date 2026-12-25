import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { sharedForGrootman } from '$lib/server/grootman';

/** GM-19 · every goal his men shared with him, the unanswered first. Only his own men's (the mentorship decides, on the server). */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=%2Fgrootman%2Frequests');
  setHeaders({ 'cache-control': 'no-store' });
  try {
    const all = await sharedForGrootman(locals.session.accountId);
    return { failed: false, asks: all.map(({ shareId, mentorshipId, memberHandle, title, cosignedAt, tweak }) => ({ shareId, mentorshipId, memberHandle, title, signed: !!cosignedAt, suggested: !!tweak })) };
  } catch { return { failed: true, asks: [] }; }
};
