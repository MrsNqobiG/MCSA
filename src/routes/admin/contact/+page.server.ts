import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { NOT_READ, NotReadable } from '$lib/server/crypto';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { answerNote, contactDesk } from '$lib/server/contact';
import { FMT_DATE_TIME } from '$lib/sa-time';

/** F38: the staff side of ST-27. Admins only; every man whose note is shown has the read in his own log. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { notes: (await contactDesk(me)).map((n) => ({ ...n, when: FMT_DATE_TIME.format(new Date(n.at)) })) };
};

const Answer = z.object({ id: z.uuid(), answer: z.string().trim().min(1).max(1000) });
export const actions: Actions = {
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
