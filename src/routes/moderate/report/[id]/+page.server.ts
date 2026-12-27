import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MODERATORS, decideReport } from '$lib/server/reports';
import { askBan } from '$lib/server/bans';
import { manOfReport, reportDetail } from '$lib/server/report-detail';
import { WHAT_MOST, askHisSide, hisSide } from '$lib/server/report-account';
import { recordStaffRead } from '$lib/server/staff-read';
import { auditEvent } from '$lib/server/audit';

// plain page: the app's own code is not loaded here
export const csr = false;

/** MD-08, MD-15 (F169). A logged, justified view, as on /moderate: without a reason he goes there to give one. */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
  const why = (url.searchParams.get('why') ?? '').trim().slice(0, 200);
  if (!why) throw redirect(303, '/moderate');
  const back = `/moderate?why=${encodeURIComponent(why)}`;
  let got; try { got = await reportDetail(me, params.id); } catch { return { why, back, down: true, report: null, whatMost: WHAT_MOST, side: null }; }
  if (!got) return { why, back, down: false, report: null, whatMost: WHAT_MOST, side: null };
  // written down before anything is shown: no record, no page
  try {
    await auditEvent(me.accountId, 'moderate.report_opened', { reportId: got.report.id, reason: why });
    await recordStaffRead(me, got.subjects, 'report_review');
    if (got.reporter && got.report.reason) await recordStaffRead(me, [got.reporter], 'report_filed');
  } catch { return { why, back, down: true, report: null, whatMost: WHAT_MOST, side: null }; }
  try { return { why, back, down: false, report: got.report, whatMost: WHAT_MOST, side: got.report.pro ? await hisSide(got.report.id) : null }; } catch { return { why, back, down: true, report: null, whatMost: WHAT_MOST, side: null }; }
};
const SAY = {
  forbidden: 'You are not a moderator any more, so nothing changed.', own: 'This is about you, so a different moderator decides. Nothing changed.',
  not_found: 'Somebody decided this report already. Nothing changed.',
  bad_request: 'Pick what happens and the rule, and write your note. "Another rule" also needs a line to him. Nothing changed.'
};
const Step = z.object({ step: z.string().regex(/^(warn|[1-9]\d{0,3})$/), rule: z.string().min(1).max(40), toHim: z.string().max(300), note: z.string().trim().min(1).max(300) });
/** MD-10, MD-11 (F194): it stays up, and he is warned or paused in this one room. The report is closed with it. */
const Ban = z.object({ rule: z.string().min(1).max(40), toHim: z.string().max(300), note: z.string().trim().min(1).max(300) });
const NO_BAN = {
  forbidden: SAY.forbidden, own: SAY.own, bad_request: SAY.bad_request, staff: 'He works here. An admin takes his role away first. Nothing was asked.', already: 'Somebody has asked for this already, or he is banned now. Nothing was asked.',
  not_found: 'This report was decided already, or his account is gone. Nothing was asked.', gone: SAY.not_found
};
const NO_SIDE = {
  forbidden: SAY.forbidden, own: SAY.own, bad_request: `Write what he should answer, up to ${WHAT_MOST} letters. Nothing was sent.`, not_found: SAY.not_found, not_a_professional: 'He does not work here as a professional now, so nothing was sent.',
  names_him: 'Your words name the man who reported it. Take the name out. Nothing was sent.', already: 'He was asked already. Nothing new was sent.'
};
export const actions: Actions = {
  /** PR-54 (F218): asks a professional for his side, in the moderator's own words. The report stays open. */
  side: async ({ locals, params, request }) => {
    const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role'), f = await request.formData(), what = String(f.get('what') ?? '').slice(0, 400), kept = { what };
    let r; try { r = await askHisSide(me, params.id, what); } catch { return fail(503, { kept, message: 'MCSA could not save that. Open this report again to see if he was asked.' }); }
    return r.ok ? { asked: 'Asked. He gets a notice. This report is still open.' } : fail(r.reason === 'forbidden' ? 403 : r.reason === 'bad_request' ? 400 : 409, { kept, message: NO_SIDE[r.reason] });
  },
  /** MD-10 (F200): asks one admin for a ban. The report stays open: keep or remove is a decision of its own. */
  ban: async ({ locals, params, request }) => {
    const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role'), f = await request.formData(), s = (k: string) => String(f.get(k) ?? '').slice(0, 400);
    const kept = { ban: 'on', rule: s('rule'), toHim: s('toHim'), note: s('note') }, p = Ban.safeParse(kept);
    if (!p.success) return fail(400, { kept, message: SAY.bad_request });
    let r; try { const man = await manOfReport(params.id); r = man ? await askBan(me, man, p.data, params.id) : { ok: false as const, reason: 'not_found' as const }; } catch { return fail(503, { kept, message: 'MCSA could not save that. Nothing was saved, and nobody was told. Try again.' }); }
    return r.ok ? { asked: 'Asked. One admin decides. Nothing has changed for him yet, and this report is still open.' } : fail(r.reason === 'forbidden' ? 403 : 409, { kept, message: NO_BAN[r.reason] });
  },
  step: async ({ locals, params, request }) => {
    const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role'), f = await request.formData(), s = (k: string) => String(f.get(k) ?? '').slice(0, 400);
    const kept = { step: s('step'), rule: s('rule'), toHim: s('toHim'), note: s('note') }, p = Step.safeParse(kept);
    if (!p.success) return fail(400, { kept, message: SAY.bad_request });
    const hours = p.data.step === 'warn' ? 0 : Number(p.data.step);
    let r; try { r = await decideReport(me, params.id, 'kept', p.data.note, { rule: p.data.rule, toHim: p.data.toHim, warn: !hours, timeoutHours: hours }); } catch { return fail(503, { kept, message: 'MCSA could not save that. Open this report again to see if it went through.' }); }
    if (!r.ok) return fail(r.reason === 'forbidden' ? 403 : 409, { kept, message: SAY[r.reason] });
    return { done: hours ? 'He is paused in this room, and told why. It stays up.' : 'He is warned, and told why. It stays up.' };
  }
};
