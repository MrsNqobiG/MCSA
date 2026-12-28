import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { canSeal, NOT_READ, NotReadable } from '$lib/server/crypto';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { answerNote, contactDesk, tellLost } from '$lib/server/contact';
import { FMT_DATE_TIME } from '$lib/sa-time';

/** F38: the staff side of ST-27. Admins only; every man whose note is shown has the read in his own log. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  const desk = await contactDesk(me), when = <T extends { at: string }>(n: T) => ({ ...n, when: FMT_DATE_TIME.format(new Date(n.at)) });
  return { notes: desk.notes.map(when), lost: desk.lost.map(when), more: desk.more, canTell: canSeal() };
};

const NO_KEY = 'This server has no field key, so no note opens here. Nothing was sent. The key has to be put back first.'; // L942
const Answer = z.object({ id: z.uuid(), answer: z.string().trim().min(1).max(1000) });
export const actions: Actions = {
  tell: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role'), id = z.uuid().safeParse((await request.formData()).get('id'));
    if (!id.success) return fail(400, { bad: true, id: '', answer: '', message: 'Nothing was sent. Load this page again.' });
    if (!canSeal()) return fail(503, { bad: true, id: '', answer: '', message: NO_KEY });
    try {
      return (await tellLost(me.accountId, id.data)) ? { bad: false, message: 'He is told in the app that we lost his words, and can write again.' } : fail(409, { bad: true, id: '', answer: '', message: 'Nothing was sent: he has been told already, his words open now, or the note is gone.' });
    } catch { return fail(503, { bad: true, id: '', answer: '', message: 'MCSA could not do that. Try again.' }); }
  },
  answer: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const raw = Object.fromEntries(await request.formData()), answer = String(raw.answer ?? '').replace(/\r\n/g, '\n').slice(0, 1000);
    const kept = { bad: true, id: String(raw.id ?? ''), answer };
    const p = Answer.safeParse({ id: raw.id, answer });
    if (!p.success) return fail(400, { ...kept, message: 'Write an answer first. Nothing was sent.' });
    try {
      return (await answerNote(me.accountId, p.data.id, p.data.answer)) ? { bad: false, message: 'Sent. He sees it in the app.' } : fail(409, { ...kept, message: 'Somebody has answered this one already, or he deleted it. Nothing was sent.' });
    } catch (e) { return e instanceof NotReadable ? fail(409, { ...kept, message: NOT_READ }) : fail(503, { ...kept, message: 'MCSA could not save that. Your words are still here. Try again.' }); }
  }
};
