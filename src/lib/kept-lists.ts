/**
 * kept-lists.ts — F502 (operator, 30 Dec 2026: "Keep them encrypted"): the last list he saw on four pages that need MCSA, so he can still read
 * it with no signal (/settings/kept). In the same encrypted store as his unfinished words (private-store.js), one set per man, deleted at
 * log-out. Only what each page picks: a handle and a time, never why he booked, never a word of a conversation, never his name or area.
 */
import { hisPhone } from './his-phone.js';
import { inTurn, privateStore } from './private-store.js';

const store = privateStore('mcsa-drafts'), DAYS = 30; // stand-in: older than this, a list is more likely wrong than useful
export type Row = { t: string; d: string[] };
export type ListName = 'men' | 'bookings' | 'events' | 'partners';
export type KeptList = { list: ListName; at: number; rows: Row[] };
const all = async () => (await store.list()).records.filter((r) => typeof r.value.list === 'string');

export const keptLists = async (): Promise<KeptList[]> => (await all()).map((r) => r.value as KeptList).filter((l) => l.at > Date.now() - DAYS * 86_400_000);
/** What the page shows now takes the place of what was kept; an empty list is kept as nothing. Only for a man who is signed in. */
export const keepList = async (list: ListName, rows: Row[]): Promise<void> => (await hisPhone()) ? inTurn('mcsa-drafts', async () => {
  const old = (await all()).filter((r) => r.value.list === list);
  if (rows.length) await store.add({ list, at: Date.now(), rows: rows.slice(0, 50) } satisfies KeptList);
  for (const r of old) await store.remove(r.id);
}).catch(() => {}) : undefined; // storage is blocked or full: the page itself is fine
export const forgetLists = (): Promise<void> => inTurn('mcsa-drafts', async () => { for (const r of await all()) await store.remove(r.id); });
