import { randomUUID } from 'node:crypto';
import { error, fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import cfg from '../../../../config/net.v0.json';
import { callNet, callPage, didHelp, netOpen } from '$lib/server/net';

export const csr = false;
const NOT = {
  closed: 'Not sent. Your Net is not open yet. The numbers on this page work now.', empty: 'Not sent. Nobody is in your Net yet. The numbers on this page work now.',
  limit: "Not sent. You've called your Net as often as you can today. The numbers on this page work now.", nobody_now: 'Not sent. Nobody in your Net can get another call this week. The numbers on this page work now.'
};
const Call = z.object({ line: z.string().max(2000).catch(''), ref: z.uuid().catch('') });
const Helped = z.object({ id: z.uuid().catch(''), how: z.enum(['yes', 'a_bit', 'not_really', 'skipped']).catch('skipped') });

/** N17, HP-17. The numbers show whatever happens to the rest. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' });
  const me = locals.session;
  return { signedIn: Boolean(me), open: netOpen(), handle: me?.handle ?? '', max: cfg.maxLine, ref: randomUUID(), ...(me ? await callPage(me.accountId).catch(() => ({ members: 0, ask: null })) : { members: 0, ask: null }) };
};
export const actions: Actions = {
  call: async ({ locals, request }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    const f = Call.parse(Object.fromEntries(await request.formData()));
    if (!f.ref) return fail(400, { line: f.line, message: 'Not sent. Try again.' });
    if (f.line.length > cfg.maxLine) return fail(400, { line: f.line, message: `Not sent. Keep it to ${cfg.maxLine} characters.` });
    try {
      const r = await callNet(locals.session.accountId, f.line, f.ref);
      return r.ok ? { to: r.to } : fail(409, { line: f.line, message: NOT[r.reason] });
    } catch { return fail(503, { line: f.line, message: "We can't say if it was sent. The numbers on this page work now." }); }
  },
  helped: async ({ locals, request }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    const f = Helped.parse(Object.fromEntries(await request.formData()));
    await didHelp(locals.session.accountId, f.id, f.how);
    return { thanks: true };
  }
};
