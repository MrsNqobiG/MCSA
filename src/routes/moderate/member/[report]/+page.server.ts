import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import mod from '../../../../../config/moderation.v0.json';
import { requireStaff } from '$lib/server/authz';
import { auditEvent } from '$lib/server/audit';
import { decidedBefore } from '$lib/server/notices';
import { aboutReport, decideReport } from '$lib/server/reports';
import { recordStaffRead } from '$lib/server/staff-read';
import { whenSA } from '$lib/notices-client';
import type { Actions, PageServerLoad } from './$types';

/**
 * MD-10 (L1154): what was decided about a man before, and a warning that leaves his post up. Opened from one open report and
 * closed with it, so it is never a way to look a man up. Enforcement side only: nothing clinical is read here.
 */
const ROLES: ('moderator' | 'admin')[] = ['moderator', 'admin'];
const Warn = z.object({ rule: z.string().max(40), toHim: z.string().max(300), note: z.string().trim().min(1).max(300) });

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ROLES, 'moderator role'), r = await aboutReport(params.report);
  if (!r) error(404, 'That report is decided already, or it is gone.');
  if (r.accountId === me.accountId) error(403, 'This report is about you, so another moderator reads it.');
  await auditEvent(me.accountId, 'moderate.member_viewed', { reportId: r.id });
  await recordStaffRead(me, [r.accountId], 'report_review'); // N33: he sees that it was read
  const before = (await decidedBefore(r.accountId)).map((b) => ({ ...b, at: whenSA(b.at) }));
  return { handle: r.handle, kind: r.kind, words: r.words, room: r.room, canWarn: r.canWarn, before, rules: mod.rules };
};

export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    const me = requireStaff(locals, ROLES, 'moderator role'), typed = Object.fromEntries(await request.formData()) as Record<string, string>, form = Warn.safeParse(typed);
    if (!form.success) return fail(400, { typed, message: 'Write your note for the team first. Keep each box to 300 letters or fewer.' }); // ⟦COPY-UNREVIEWED⟧
    const { rule, toHim, note } = form.data;
    if (!mod.rules.some((x) => x.id === rule)) return fail(400, { typed, message: 'Pick the rule it broke.' });
    if (rule === 'other' && !toHim.trim()) return fail(400, { typed, message: '"Another rule" needs a line he will read, so he knows which one.' });
    const res = await decideReport({ accountId: me.accountId, role: me.role }, params.report, 'kept', note, { rule, toHim }, true);
    if (!res.ok) return fail(400, { typed, message: 'No warning was sent. The report was already decided, or his words are gone.' });
    redirect(303, '/moderate/member/sent');
  }
};
