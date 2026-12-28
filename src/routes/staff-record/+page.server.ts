import { requireStaff } from '$lib/server/authz';
import { DAYS, MOST, staffRecord } from '$lib/server/staff-record';
import type { PageServerLoad } from './$types';

/** MD-22 and PR-42 (L1143): each staff member reads their own record and nobody else's; the account comes from the sign-in, never from the address. */
const day = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'long', day: 'numeric', month: 'long' });
const clock = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', hour: '2-digit', minute: '2-digit', hour12: false });
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ['expert', 'moderator', 'admin'], 'staff role');
  const { lines, more } = await staffRecord(me.accountId);
  const days: { day: string; lines: { time: string; what: string; outcome: string; reason: string; times: number }[] }[] = [];
  for (const { at, ...l } of lines) {
    const d = day.format(at);
    if (days.at(-1)?.day !== d) days.push({ day: d, lines: [] });
    days.at(-1)!.lines.push({ time: clock.format(at), ...l });
  }
  const back = me.role === 'expert' ? { href: '/expert', words: 'Expert desk' } : me.role === 'admin' ? { href: '/admin', words: 'Admin' } : { href: '/moderate', words: 'Moderation' };
  return { days, more, most: MOST, span: DAYS, back };
};
