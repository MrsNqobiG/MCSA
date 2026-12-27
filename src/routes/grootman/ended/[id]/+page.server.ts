import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { endedPair } from '$lib/server/grootman';

/** GM-32 (F365). The session decides whose; another man's pairing reads as "not here". */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(`/grootman/ended/${params.id}`)}`);
  setHeaders({ 'cache-control': 'no-store' });
  let p; try { p = await endedPair(locals.session.accountId, params.id); } catch { return { state: 'down' as const, handle: '', men: 0 }; }
  if (p?.again) throw redirect(303, `/grootman/${params.id}`);
  return p ? { state: 'ok' as const, handle: p.handle, men: p.men } : { state: 'none' as const, handle: '', men: 0 };
};
