import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { SHARE, askJournal, shareDesk } from '$lib/server/journal-share';
import { limited } from '$lib/server/ratelimit';
import { recordStaffRead } from '$lib/server/staff-read';

export const csr = false;
/** PR-48 (F361): ask a man in his care for journal entries. PR-49: the way to what was sent. No word of an entry is opened here. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const base = { hint: SHARE.hint, most: SHARE.maxWhy, days: SHARE.askAgainDays };
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals);
  try { const d = await shareDesk(me.accountId); await recordStaffRead(me, d.men.map((m) => m.man), 'booking'); return { ...base, down: false, asked: url.searchParams.has('asked'), ...d }; } catch { return { ...base, down: true, asked: false, men: [], copies: [] }; }
};
const Ask = z.object({ man: z.uuid(), why: z.string().max(1000) });
const WHY = { none: 'He is not in your care now, so nothing was sent.', empty: `Write one line of at most ${SHARE.maxWhy} letters. Nothing was sent.`, not_now: 'You can\'t ask him now. Nothing was sent. Look at the list below.' };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = expert(locals), raw = Object.fromEntries(await request.formData()), kept = { man: String(raw.man ?? '').slice(0, 40), why: String(raw.why ?? '').slice(0, 1000) }, p = Ask.safeParse(raw);
    if (!p.success) return fail(400, { ...kept, message: `Pick a man, and write one line. Nothing was sent.` });
    if (await limited(`journal-ask:${me.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { ...kept, message: 'That was a lot at once. Nothing was sent. Try again in an hour.' });
    let r; try { r = await askJournal(me.accountId, p.data.man, p.data.why); } catch { return fail(503, { ...kept, message: 'MCSA didn\'t answer, so we can\'t say if it was sent. Open this page again to see.' }); }
    if (!r.ok) return fail(409, { ...kept, message: WHY[r.reason] });
    throw redirect(303, '/expert/journal?asked');
  }
};
