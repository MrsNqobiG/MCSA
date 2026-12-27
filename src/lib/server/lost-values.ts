import { z } from 'zod';

/**
 * L942: stored values a named person has recorded as lost for good (docs/runbooks/field-key-rotation.md, "The list"): no key opens
 * them, so that value alone is no news. A new one under the same key is. Read by crypto.ts, so it knows nothing of the stores or keys.
 */
export type LostValue = { purpose: string; sha256: string };
const some = z.string().trim().min(1);
const Lost = z.object({ purpose: some, sha256: z.string().regex(/^[0-9a-f]{64}$/i), ledger: some, by: some, on: z.iso.date() });
/** The list is typed by hand. Whatever is wrong in it is left out and counted, never thrown: the help page starts with this file too. */
export function readLost(list: unknown, purposes: readonly string[]): { values: LostValue[]; bad: number } {
  if (!Array.isArray(list)) return { values: [], bad: 1 };
  const read = list.map((v) => Lost.refine((l) => purposes.includes(l.purpose)).safeParse(v));
  return { values: read.flatMap((r) => (r.success ? [r.data] : [])), bad: read.filter((r) => !r.success).length };
}
