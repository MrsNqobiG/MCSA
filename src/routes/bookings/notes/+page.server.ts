import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { limited } from '$lib/server/ratelimit';
import type { Actions, PageServerLoad } from './$types';
import cfg from '../../../../config/session-notes.v0.json';
import { askForNotes, MOST, myNotes, notesYes, sayWrong, setNotesYes } from '$lib/server/session-notes';

export const csr = false;
/** F352: the man's side. His yes or no to notes, what is kept, asking for his notes, reading them, and saying one is wrong. */
const DONE: Record<string, string> = { yes: 'Saved. A professional you have a session with may keep notes about it here.', no: 'Done. Nothing new is written, and the notes that are here are closed to the professional.', asked: 'Asked. The professional is told. You read here when there is an answer.', wrong: 'Sent. The professional is told. You read here what they answer.' };
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const base = { consent: cfg.consent, most: MOST.ask, done: DONE[url.searchParams.get('done') ?? ''] ?? '', yes: false, list: [] as Awaited<ReturnType<typeof myNotes>> };
  if (!locals.session) return { ...base, state: 'signed_out' as const };
  try { const [yes, list] = await Promise.all([notesYes(locals.session.accountId), myNotes(locals.session.accountId)]); return { ...base, state: 'ok' as const, yes, list }; } catch { return { ...base, state: 'down' as const }; }
};
const OUT = 'You are signed out. Sign in, then try again. Nothing was sent.', UNSURE = 'MCSA didn\'t answer, so we can\'t say if that went through. Open this page again to see.', WHY: Record<string, string> = { none: 'That can\'t be done now. Nothing was sent.', asked: 'You already asked. There is no answer yet.', left: 'This professional is not with MCSA now, so nobody can answer you here. Nothing was sent. Write to the team instead.', empty: 'Write what is wrong first.', too_long: 'That is too long. Nothing was sent.' };
const Ref = z.uuid();
export const actions: Actions = {
  agree: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: OUT }); const what = (await request.formData()).get('yes'); if (what !== 'yes' && what !== 'no') return fail(400, { message: WHY.none });
    try { await setNotesYes(locals.session.accountId, what === 'yes'); } catch { return fail(503, { message: UNSURE }); } throw redirect(303, `/bookings/notes?done=${what}`);
  },
  ask: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: OUT }); const ref = Ref.safeParse((await request.formData()).get('ref')); if (!ref.success) return fail(400, { message: WHY.none });
    if (await limited(`note-ask:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was sent. Try again in an hour.' });
    let r; try { r = await askForNotes(locals.session.accountId, ref.data); } catch { return fail(503, { message: UNSURE }); } if (!r.ok) return fail(409, { message: WHY[r.reason] }); throw redirect(303, '/bookings/notes?done=asked');
  },
  wrong: async ({ locals, request }) => {
    const f = await request.formData(), words = String(f.get('words') ?? ''), ref = Ref.safeParse(f.get('ref')); if (!locals.session) return fail(401, { message: OUT }); if (!ref.success) return fail(400, { message: WHY.none });
    if (await limited(`note-wrong:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was sent, and your words are still here. Try again in an hour.', ref: ref.data, words });
    let r; try { r = await sayWrong(locals.session.accountId, ref.data, words); } catch { return fail(503, { message: UNSURE, ref: ref.data, words }); } if (!r.ok) return fail(400, { message: WHY[r.reason], ref: ref.data, words }); throw redirect(303, '/bookings/notes?done=wrong');
  }
};
