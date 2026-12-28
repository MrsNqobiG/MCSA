import { dayOf } from './sa-time';

// PF-07 (F67, corrected by F136): what his sponsor offers, in words. No booking records who paid for it, so nothing here says what
// is used, left, free or paid. Never the sponsor's pool size, and never other men.
export type Offer = { sponsor: string; perYear: number; /** the contract's last day, once it is over (F377) */ over?: string | null };
export const offerLine = (m: Offer): string => m.over ? `Your code from ${m.sponsor} is on, but its sessions ended on ${dayOf(m.over)}.` : `Your code from ${m.sponsor} is on. They offer ${m.perYear} ${m.perYear === 1 ? 'session' : 'sessions'} a year for each man.`;
/** What the server sent, checked: anything that is not plainly his sponsor or plainly "none" is no answer. */
export function offerFrom(body: unknown): Offer | 'none' | 'error' {
  if (!body || typeof body !== 'object' || !('mine' in body)) return 'error';
  const m = (body as { mine: unknown }).mine;
  if (m === null) return 'none';
  const c = m as Partial<Offer> | undefined;
  return c && typeof c.sponsor === 'string' && c.sponsor !== '' && Number.isInteger(c.perYear) ? { sponsor: c.sponsor, perYear: c.perYear as number, ...(typeof c.over === 'string' && /^\d{4}-\d\d-\d\d$/.test(c.over) ? { over: c.over } : {}) } : 'error';
}
