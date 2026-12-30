import type { PageServerLoad } from './$types';
import { LEAST, PEOPLE, published } from '$lib/server/transparency';

/** N74 (F374): anybody, signed in or not. The part of each agreed report that counts what men did with other people. The same two admins, the same check. */
export const load: PageServerLoad = async ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); const base = { items: PEOPLE.items, least: LEAST };
  try { return { ...base, down: false, all: (await published()).filter((r) => PEOPLE.items.some(([k]) => k in r.figures)).map((r) => ({ quarter: r.quarter, at: r.at, figures: Object.fromEntries(PEOPLE.items.map(([k]) => [k, r.figures[k] ?? null])) })) }; } catch { return { ...base, down: true, all: [] }; }
};
