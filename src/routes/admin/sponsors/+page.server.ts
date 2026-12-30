import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { generalDesk, setGeneral } from '$lib/server/session-pools';
import { addSponsor, issueCode, setDates, setPool, sponsorDesk, takeBackCode, MAX_CODE_DAYS } from '$lib/server/sponsor-codes';

/** F65 · the sponsor desk (ST-20). Admins only, second factor first (authz.ts). Totals only, and only from 10 men up; never who. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { ...(await sponsorDesk()), general: await generalDesk() };
};
const sessions = z.coerce.number().int().min(0).max(100_000);
const dates = { from: z.iso.date(), to: z.iso.date() }, inOrder = (d: { from: string; to: string }) => d.to >= d.from;
const Add = z.object({ name: z.string().trim().min(1).max(80), perYear: z.coerce.number().int().min(1).max(52), sessions, ...dates }).refine(inOrder);
const Dates = z.object({ sponsorId: z.uuid(), ...dates }).refine(inOrder);
const Code = z.object({ sponsorId: z.uuid(), days: z.coerce.number().int().min(1).max(MAX_CODE_DAYS) });
const Pool = z.object({ sponsorId: z.uuid(), sessions }), General = z.object({ sessions, perMan: z.coerce.number().int().min(1).max(52) });
const DOWN = "MCSA didn't answer, so we can't say if that was saved. Reload the page to see.";
type Said = { bad: boolean; message: string; code?: string };
export const actions: Actions = {
  add: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const p = Add.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { bad: true, message: 'Give a name, 1 to 52 sessions a man a year, the sessions paid for (0 or more), and a last day that is not before the first. Nothing changed.' } satisfies Said);
    try {
      const r = await addSponsor(me.accountId, p.data.name, p.data.perYear, p.data.sessions, p.data.from, p.data.to);
      return r.ok ? ({ bad: false, message: `${p.data.name} is added. Issue a code for its men below.` } satisfies Said) : fail(409, { bad: true, message: 'A sponsor with that name is already here. Nothing changed.' } satisfies Said);
    } catch { return fail(503, { bad: true, message: DOWN } satisfies Said); }
  },
  code: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const p = Code.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { bad: true, message: `Say how many days the code works for, 1 to ${MAX_CODE_DAYS}. Nothing changed.` } satisfies Said);
    try {
      const r = await issueCode(me.accountId, p.data.sponsorId, p.data.days);
      return r.ok ? ({ bad: false, message: 'New code. Copy it now: it is shown this once and cannot be read again.', code: r.code } satisfies Said) : fail(409, { bad: true, message: r.reason === 'no_contract' ? 'This contract has no dates yet, or it has ended. Set its dates first. Nothing changed.' : 'That sponsor is no longer here. Nothing changed.' } satisfies Said);
    } catch { return fail(503, { bad: true, message: DOWN } satisfies Said); }
  },
  dates: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const p = Dates.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { bad: true, message: 'Give both days, and a last day that is not before the first. Nothing changed.' } satisfies Said);
    try { return (await setDates(me.accountId, p.data.sponsorId, p.data.from, p.data.to)) ? ({ bad: false, message: 'The dates are saved.' } satisfies Said) : fail(409, { bad: true, message: 'That sponsor is no longer here. Nothing changed.' } satisfies Said); }
    catch { return fail(503, { bad: true, message: DOWN } satisfies Said); }
  },
  general: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const p = General.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { bad: true, message: 'Type the sessions left (0 or more) and 1 to 52 sessions a man a year. Nothing changed.' } satisfies Said);
    try { await setGeneral(me.accountId, p.data.sessions, p.data.perMan); return { bad: false, message: 'The general pool is saved.' } satisfies Said; }
    catch { return fail(503, { bad: true, message: DOWN } satisfies Said); }
  },
  pool: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const p = Pool.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { bad: true, message: 'Type the sessions left as a whole number, 0 or more. Nothing changed.' } satisfies Said);
    try { return (await setPool(me.accountId, p.data.sponsorId, p.data.sessions)) ? ({ bad: false, message: `Saved. Sessions left: ${p.data.sessions}.` } satisfies Said) : fail(409, { bad: true, message: 'That sponsor is no longer here. Nothing changed.' } satisfies Said); }
    catch { return fail(503, { bad: true, message: DOWN } satisfies Said); }
  },
  takeBack: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const id = z.uuid().safeParse((await request.formData()).get('codeId'));
    if (!id.success) return fail(400, { bad: true, message: 'Nothing changed.' } satisfies Said);
    try { return (await takeBackCode(me.accountId, id.data)) ? ({ bad: false, message: 'That code no longer works for new men. Men already in stay in.' } satisfies Said) : fail(409, { bad: true, message: 'It was already taken back. Nothing changed.' } satisfies Said); }
    catch { return fail(503, { bad: true, message: DOWN } satisfies Said); }
  }
};
