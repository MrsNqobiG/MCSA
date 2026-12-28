import type { PageServerLoad } from './$types';
import { LEAST, groupsIn, published } from '$lib/server/transparency';
import { wentOut } from '$lib/server/releases';

/** N78 (F262): anybody, signed in or not (operator, 26 Dec). Only reports two different admins agreed on, already past the disclosure check, and never who they were. */
export const load: PageServerLoad = async ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const base = { least: LEAST };
  try { return { ...base, down: false, all: (await published()).map((r) => ({ ...r, groups: groupsIn(r.figures).filter((g) => !g.men) })), out: await wentOut() }; } catch { return { ...base, down: true, all: [], out: [] }; }
};
