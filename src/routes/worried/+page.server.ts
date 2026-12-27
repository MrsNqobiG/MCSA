import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions } from './$types';
import { raiseWorry } from '$lib/server/worried';
import { myMen } from '$lib/server/grootman';
import copy from '../../../config/worried-page.v0.json';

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
      const r = await raiseWorry({ accountId, aboutHandle: handle, note, from, clientRef: ref });
      return r.ok ? { sent: true, onDuty: r.onDuty } : no(r.reason === 'limit' ? 429 : 400, r.reason);
    } catch {
      return no(503, 'failed');
    }
  }
};
