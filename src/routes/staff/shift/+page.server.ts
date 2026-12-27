import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { z } from 'zod';
import { requireStaff } from '$lib/server/authz';
import { endShift, NOTE_MOST, shiftNow, startShift } from '$lib/server/shifts';
import { noticeRead } from '$lib/server/staff-notice';
import { care, lastWeek } from '$lib/server/shift-care';
import { openSecondLooks } from '$lib/server/notices';
import { uncheckedWords } from '$lib/server/unchecked-words';
import { staffSummary } from '$lib/server/staff-summary';

// plain page: the app's own code is not loaded here
export const csr = false;

/** MD-03, MD-18 (F168). Counts only: no man's name or words are read here, so nothing needs a reason typed first. */
const mod = (locals: App.Locals) => requireStaff(locals, ['moderator', 'admin'], 'moderator role');
const Note = z.string().max(5000).catch(''); // the length he may use is checked in endShift, so his words come back to him
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = mod(locals), base = { most: NOTE_MOST, ended: url.searchParams.has('ended') };
  // one failing never hides the other: a man can end his shift when the counts are away
  const [shift, read, waiting, looks, mine, weeks, late] = await Promise.all([shiftNow(me.accountId).catch(() => null), noticeRead(me.accountId).catch(() => undefined), staffSummary(me).then((s) => s?.moderate && { reports: s.moderate.reports, rallies: s.moderate.rallies, words: s.moderate.words, distress: s.review?.open ?? 0, files: s.verify?.pending ?? 0 }).catch(() => null),
    openSecondLooks(me).then((l) => l.items.length).catch(() => null), care(me.accountId).catch(() => null), lastWeek(me.accountId).catch(() => 0), uncheckedWords(me).then((u) => u.items.length + u.more).catch(() => 0)]);
  return { ...base, shift, notice: read === undefined || read?.current ? 'read' : read ? 'changed' : 'new', waiting: waiting ? { ...waiting, looks: looks ?? 0, late } : null, care: mine && { read: mine.read, offered: mine.offered, restUntil: mine.restUntil, support: mine.support, recent: mine.recent }, weeks };
};
export const actions: Actions = {
  start: async ({ locals }) => {
    const me = mod(locals).accountId;
    try { await startShift(me); } catch { return fail(503, { message: 'MCSA could not save that. Your shift has not started. Try again.' }); }
    throw redirect(303, '/staff/shift');
  },
  end: async ({ locals, request }) => {
    const me = mod(locals).accountId, note = Note.parse((await request.formData()).get('note'));
    let r; try { r = await endShift(me, note); } catch { return fail(503, { message: 'MCSA could not save that. Your shift is still on. Try again.', note }); }
    if (!r.ok && r.reason !== 'not_on') return fail(400, { note, message: r.reason === 'too_long' ? `A note can be at most ${NOTE_MOST} letters. Your shift is still on.` : `"${r.word}" is a man's name on MCSA. Take it out: a note is about the work, never about a man. Your shift is still on.` });
    if (!r.ok) return fail(409, { note, message: 'Your shift had already ended, so the note was not sent. Start a shift to leave a note.' });
    throw redirect(303, '/staff/shift?ended');
  }
};
