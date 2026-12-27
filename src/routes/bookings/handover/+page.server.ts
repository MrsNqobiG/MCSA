import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { limited } from '$lib/server/ratelimit';
import type { Actions, PageServerLoad } from './$types';
import { CONSENT, myHandovers, passOn, stopPassing, WORDING } from '$lib/server/handover-note';

export const csr = false;
/** F357 (PR-46), the man's side: he reads what a professional wrote for a colleague, and only he passes it on. */
const DONE: Record<string, string> = { passed: 'Passed on. They are told there is a note for them.', stopped: 'Stopped. They can\'t open it any more.' };
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const base = { consent: CONSENT, wording: WORDING, done: DONE[url.searchParams.get('done') ?? ''] ?? '', notes: [] as Awaited<ReturnType<typeof myHandovers>> };
  if (!locals.session) return { ...base, state: 'signed_out' as const };
  try { return { ...base, state: 'ok' as const, notes: await myHandovers(locals.session.accountId) }; } catch { return { ...base, state: 'down' as const }; }
};
const Form = z.object({ id: z.uuid(), wording: z.string().max(64) });
const WHY: Record<string, string> = { none: 'That can\'t be done now. Nothing was passed on.', book_first: 'Book them first. Nothing was passed on.', words_changed: 'The words on this page have changed. Nothing was passed on. Read them again, then choose.' };
const OUT = 'You are signed out. Sign in, then try again. Nothing was changed.', UNSURE = 'MCSA didn\'t answer, so we can\'t say if that went through. Open this page again to see.';
export const actions: Actions = {
  pass: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: OUT }); const p = Form.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: WHY.none });
    if (await limited(`handover-pass:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was passed on. Try again in an hour.' });
    let r; try { r = await passOn(locals.session.accountId, p.data.id, p.data.wording); } catch { return fail(503, { message: UNSURE }); } if (!r.ok) return fail(409, { message: WHY[r.reason] }); throw redirect(303, '/bookings/handover?done=passed');
  },
  stop: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: OUT }); let ok; try { ok = await stopPassing(locals.session.accountId, String((await request.formData()).get('id') ?? '')); } catch { return fail(503, { message: UNSURE }); }
    if (!ok) return fail(409, { message: 'There is nothing to stop here. Open this page again to see.' }); throw redirect(303, '/bookings/handover?done=stopped');
  }
};
