// PF-07 "free sessions left" (F-next): what his sponsor still covers this year, in words. The numbers are his own: sessions a year
// as the sponsor set them, less his confirmed bookings since 1 January. Never the sponsor's pool size, and never other men.
export type Covered = { sponsor: string; perYear: number; usedThisYear: number; poolEmpty: boolean };
export const sessionsLeft = (m: Covered): number => Math.max(0, m.perYear - m.usedThisYear);
/** One plain line. `kind` lets the page pick a look without reading the words. */
export function coveredLine(m: Covered): { kind: 'left' | 'used_up' | 'pool_empty'; text: string } {
  const left = sessionsLeft(m);
  if (left === 0) return { kind: 'used_up', text: `You have used the sessions ${m.sponsor} covers this year. Your count starts again in January.` };
  if (m.poolEmpty) return { kind: 'pool_empty', text: `${m.sponsor}'s sessions are used up for now. Yours open again when the sponsor adds more.` };
  return { kind: 'left', text: `${left} of ${m.perYear} free ${m.perYear === 1 ? 'session' : 'sessions'} left this year, paid by ${m.sponsor}.` };
}
/** What the server sent, checked: anything that is not plainly his sponsor or plainly "none" is no answer. */
export function coverFrom(body: unknown): Covered | 'none' | 'error' {
  if (!body || typeof body !== 'object' || !('mine' in body)) return 'error';
  const m = (body as { mine: unknown }).mine;
  if (m === null) return 'none';
  const c = m as Partial<Covered> | undefined;
  return c && typeof c.sponsor === 'string' && c.sponsor !== '' && Number.isInteger(c.perYear) && Number.isInteger(c.usedThisYear) && typeof c.poolEmpty === 'boolean'
    ? { sponsor: c.sponsor, perYear: c.perYear as number, usedThisYear: c.usedThisYear as number, poolEmpty: c.poolEmpty } : 'error';
}
