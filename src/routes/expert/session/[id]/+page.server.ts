import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { BEFORE, LINES_READ, beforeSession, linesFor, startSession } from '$lib/server/before-session';
import { recordStaffRead } from '$lib/server/staff-read';

export const csr = false;
/** PR-25 (F363): the checklist before a session, and the start. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const base = { lead: BEFORE.lead, keepOut: BEFORE.keepOut, wording: LINES_READ };
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), none = { ...base, handle: '', at: null, mode: '', startedAt: null, first: false, lines: [], id: '' };
  try {
    const b = await beforeSession(me.accountId, params.id); if (!b) return { ...none, state: 'none' as const };
    await recordStaffRead(me, [b.man], 'booking');
    return { ...base, state: 'ok' as const, id: b.id, handle: b.handle, at: b.at, mode: b.mode, startedAt: b.startedAt, first: b.first, lines: linesFor(b.first) };
  } catch { return { ...none, state: 'down' as const }; }
};
const Form = z.object({ ticked: z.array(z.string().max(20)).max(20), wording: z.string().max(32) });
const WHY = { none: 'This session can\'t be started now. Nothing was written down.', moved: 'These lines changed while your page was open. Read them again. Nothing was written down.', missing: 'Not every line is ticked. The session has not started.' };
export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    const me = expert(locals), f = await request.formData(), p = Form.safeParse({ ticked: f.getAll('line'), wording: f.get('wording') });
    if (!p.success) return fail(400, { message: WHY.missing, ticked: [] as string[] });
    let r; try { r = await startSession(me.accountId, params.id, p.data.ticked, p.data.wording); } catch { return fail(503, { message: 'MCSA didn\'t answer, so we can\'t say if that was written down. Open this page again to see. You can go on with him.', ticked: p.data.ticked }); }
    if (!r.ok) return fail(r.reason === 'missing' ? 400 : 409, { message: WHY[r.reason], ticked: p.data.ticked });
    throw redirect(303, `/expert/session/${params.id}`);
  }
};
