import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MODERATORS } from '$lib/server/reports';
import { recordStaffRead } from '$lib/server/staff-read';
import { auditEvent } from '$lib/server/audit';
import { decide, toRead } from '$lib/server/talk-questions';
import { HELD, type Held } from '$lib/question-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
const whyOf = (url: URL) => (url.searchParams.get('why') ?? '').trim().slice(0, 200);
const NONE = { items: [] as { id: string; talk: string; from: string; words: string }[], more: 0, own: 0 };

/** MD-28 (F387), the part before the talk. Written down before anything is shown: no record, no page. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = staff(locals), why = whyOf(url); if (!why) throw redirect(303, '/moderate');
  const base = { why, did: url.searchParams.get('did') };
  try {
    const { authors, ...list } = await toRead(me);
    if (list.items.length) { await auditEvent(me.accountId, 'moderate.questions_opened', { reason: why }); await recordStaffRead(me, authors, 'talk_question'); }
    return { ...base, down: false, ...list };
  } catch { return { ...base, down: true, ...NONE }; }
};
const Decide = z.object({ id: z.uuid(), what: z.enum(['through', 'help', ...(Object.keys(HELD) as Held[])]) });
export const actions: Actions = {
  default: async ({ locals, url, request }) => {
    const me = staff(locals), p = Decide.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'Pick what happens with it. Nothing changed.' });
    const { id, what } = p.data;
    let r; try { r = await decide(me, id, what === 'through' || what === 'help' ? what : { held: what }); } catch { return fail(503, { message: 'MCSA could not save that. Open this page again to see if it was answered.' }); }
    if (r !== 'ok') return fail(r === 'forbidden' ? 403 : 409, { message: 'This was answered already, or he took it back. Nothing changed.' });
    throw redirect(303, `/moderate/questions?why=${encodeURIComponent(whyOf(url) || 'answering')}&did=${what === 'through' || what === 'help' ? what : 'held'}`);
  }
};
