import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import cfg from '../../../../config/crisis-desk.v0.json';
import { requireStaff } from '$lib/server/authz';
import { closeUnreachable, unreachable } from '$lib/server/unreachable';
import { clinicalLead } from '$lib/server/clinical-lead';
import { FMT_DATE_TIME } from '$lib/sa-time';

/** F283: requests for help that nobody can reach. Admins only; dates and states, never a man's words. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  const { total, rows } = await unreachable(), l = await clinicalLead();
  return { lead: l.state === 'ok' ? l.handle : '', /* F302: who it is, for the admins only, so a wrong account is seen; never the id */ on: cfg.adminClose.on, waitHours: cfg.adminClose.waitHours, maxLetters: cfg.maxLetters, total, rows: rows.map((r) => ({ id: r.id, gone: r.gone, why: r.why, when: FMT_DATE_TIME.format(r.at) })) };
};

const SAY = {
  off: 'Closing is switched off. Nothing changed.',
  not_found: 'This one is closed already, or he can be reached after all. Nothing changed.',
  note_required: 'Write why you are closing it. Nothing changed.',
  too_long: `Use ${cfg.maxLetters} characters or fewer. Nothing changed.`,
  held: 'A professional has it now. Nothing changed.',
  contact: 'A professional made contact, so only a professional can close it. Nothing changed.',
  alerts: 'Its alerts have not all gone out yet. Nothing changed.',
  wait: 'Something happened to it a short while ago. Nothing changed.'
};
export const actions: Actions = {
  close: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const f = await request.formData(), id = String(f.get('id') ?? ''), reason = String(f.get('reason') ?? '').replace(/\r\n/g, '\n').slice(0, cfg.maxLetters + 1);
    try {
      const r = await closeUnreachable({ id, adminId: me.accountId, reason });
      return r.ok ? { bad: false, message: 'Closed. Your reason is saved with it.' } : fail(r.reason === 'note_required' || r.reason === 'too_long' ? 400 : 409, { bad: true, id, reason, message: SAY[r.reason] });
    } catch { return fail(503, { bad: true, id, reason, message: "MCSA didn't answer, so we can't say if it was closed. Open this page again to see." }); }
  }
};
