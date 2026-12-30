import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { requireStaff } from '$lib/server/authz';
import { clearNote, leaveNote, shiftNotes, stillWaiting } from '$lib/server/shift';
import type { Actions, PageServerLoad } from './$types';

/** MD-18 (L1151): the shift handover. Plain forms: works with no scripts. Nothing clinical. */
const Leave = z.object({ note: z.string().max(4000) }), Clear = z.object({ id: z.uuid() });
const ROLES: ('moderator' | 'admin')[] = ['moderator', 'admin'];
const when = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false });
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ROLES, 'moderator role');
  const [notes, waiting] = await Promise.all([shiftNotes(me), stillWaiting(me)]);
  return { waiting, notes: notes.map((n) => ({ ...n, at: when.format(n.at) })) };
};

export const actions: Actions = {
  leave: async ({ locals, request }) => {
    const me = requireStaff(locals, ROLES, 'moderator role'), form = Leave.safeParse(Object.fromEntries(await request.formData()));
    if (!form.success) return fail(400, { message: 'Keep it to 500 letters or fewer.' });
    const text = form.data.note;
    const r = await leaveNote(me, text);
    if (r.ok) return { left: true };
    const message = { empty: 'Write the note first. If there is nothing to say, you can just go.', long: 'Keep it to 500 letters or fewer.', contact: 'Take out the number, link or email address.',
      name: `"${r.word}" is a man's name in the app. Leave names out: the next moderator finds him in the queue.`, too_many: 'Too many notes are waiting to be read. Read some first.' }[r.reason]; // ⟦COPY-UNREVIEWED⟧
    return fail(400, { message, typed: text });
  },
  clear: async ({ locals, request }) => {
    const me = requireStaff(locals, ROLES, 'moderator role'), form = Clear.safeParse(Object.fromEntries(await request.formData())), how = form.success ? await clearNote(me, form.data.id) : null;
    return how ? { cleared: how } : fail(400, { message: 'That note is already gone: someone else read it.' });
  }
};
