import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions } from './$types';
import { raiseWorry } from '$lib/server/worried';
import { myMen } from '$lib/server/grootman';
import { guardedAttempt, limited } from '$lib/server/ratelimit';
import copy from '../../../config/worried-page.v0.json';
import limits from '../../../config/worried.v0.json';

const HOUR = 60 * 60 * 1000;

// No load on purpose: the page opens with no signal, with the numbers on it (config/saved-pages.v0.json).
const Form = z.object({ handle: z.string().catch('').transform((s) => s.trim().slice(0, 60)), note: z.string().catch(''), ref: z.uuid().optional().catch(undefined) });

export const actions: Actions = {
  send: async ({ locals, request, setHeaders }) => {
    setHeaders({ 'cache-control': 'private, no-store' }); // his words may come back on this page
    const { handle, note, ref } = Form.parse(Object.fromEntries(await request.formData()));
    const no = (status: number, why: keyof typeof copy.refused) => fail(status, { handle, note, message: copy.refused[why] });
    if (!locals.session) return no(401, 'signedOut');
    if (!handle) return no(400, 'noName');
    const accountId = locals.session.accountId;
    try {
      // a grootman is a mentorship row, never what the page says he is. A failed look-up never stops the worry
      const from = (await myMen(accountId).catch(() => [])).length ? 'grootman' : 'brother';
      const raise = () => raiseWorry({ accountId, aboutHandle: handle, note, from, clientRef: ref });
      // F308: only names that are not here count (20 in an hour), so nobody learns who is in MCSA by trying names. Past that a right and a wrong name get one
      // answer, true for both, and a right one is still taken. Those tries end after a day's worth, whatever the names were, or his download or the day's limit would tell him
      const tried = await guardedAttempt(`worry-name:${accountId}`, 20, HOUR, async () => { const sent = await raise(); return { ok: sent.ok || sent.reason !== 'not_found', sent }; });
      if (tried.limited) {
        if (await limited(`worry-unsaid:${accountId}`, limits.perDay, 24 * HOUR)) return no(429, 'limit');
        const sent = await raise();
        return sent.ok || sent.reason === 'not_found' ? { sent: true, unsaid: true } : no(sent.reason === 'limit' ? 429 : 400, sent.reason);
      }
      const r = tried.result.sent;
      return r.ok ? { sent: true, onDuty: r.onDuty } : no(r.reason === 'limit' ? 429 : 400, r.reason);
    } catch {
      return no(503, 'failed');
    }
  }
};
