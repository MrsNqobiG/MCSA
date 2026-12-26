import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { RESULTS, isDay, lineList, mayRecord, recordCheck } from '$lib/server/number-checks';

export const csr = false;

const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
const text = z.string().max(600).catch('');
const Form = z.object({ line: z.coerce.number().int().catch(-1), href: text, at: text, result: text, sourceName: text, sourceDate: text, note: text });
const NOT = {
  off: 'Not saved. Recording is switched off until the operator says who may do it.',
  invalid: 'Not saved. Pick what happened, and a date and time that are not in the future.',
  changed: 'Not saved. The help card has changed since you opened this page. Look at the line above and record the check again.',
  source_date: 'Not saved. That source date does not exist, or is still to come.',
  source_needed: 'Not saved. Write the official source and its date.'
};
/** what the form's own clock says, in South African time */
const local = (d: Date) => new Date(+d + 2 * 3_600_000).toISOString().slice(0, 16);

/** AD-09 — one check of one line, by the person who made it. */
export const load: PageServerLoad = async ({ locals, setHeaders, url }) => {
  const me = admin(locals);
  setHeaders({ 'cache-control': 'no-store' });
  const line = (await lineList())[Number(url.searchParams.get('line') ?? NaN)];
  if (!line) throw error(404, 'That line is not on the help card.');
  return { line, results: Object.entries(RESULTS[line.how]), may: mayRecord(me.role), now: local(new Date()) };
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = admin(locals);
    const f = Form.parse(Object.fromEntries(await request.formData()));
    const r = await recordCheck({ line: f.line, href: f.href, by: me.accountId, role: me.role, at: new Date(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(f.at) && isDay(f.at.slice(0, 10)) ? `${f.at}:00+02:00` : NaN), result: f.result, sourceName: f.sourceName, sourceDate: f.sourceDate, note: f.note });
    if (!r.ok) return fail(r.reason === 'off' ? 403 : 400, { message: NOT[r.reason], ...f });
    throw redirect(303, '/admin/numbers?saved');
  }
};
