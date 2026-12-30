import { pagesOf } from '$lib/server/http';
import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MODERATORS } from '$lib/server/reports';
import { NOTE_MOST, answerBanLook, BANS_PAGE, bansFor, decideBan, liftBan, withdrawBan, type Answer } from '$lib/server/bans';
import { recordStaffRead } from '$lib/server/staff-read';

// plain page: the app's own code is not loaded here
export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');

/** MD-10 (F200). A moderator sees the bans he asked for; an admin sees and decides them all. Who may do what is checked in bans.ts and by the database. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = staff(locals), base = { most: NOTE_MOST, admin: me.role === 'admin', did: url.searchParams.get('did') };
  try {
    const pages = pagesOf(url), most = BANS_PAGE * pages, all = await bansFor(me, most + 1), bans = all.slice(0, most);
    await recordStaffRead(me, bans.map((b) => b.man), 'report_review'); // written down before anything is shown
    return { ...base, down: false, pages, next: all.length > most ? pages + 1 : null, bans: bans.map(({ man: _, ...b }) => b) };
  } catch { return { ...base, down: true, pages: 1, next: null, bans: [] }; }
};
const Id = z.object({ id: z.uuid() }), No = Id.extend({ note: z.string().trim().min(1).max(NOTE_MOST) }), Look = No.extend({ outcome: z.enum(['stays', 'lifted']) });
const SAY: Record<Extract<Answer, { ok: false }>['reason'], string> = {
  forbidden: 'Only an admin can do that. Nothing changed.', bad_request: 'Write why first. Nothing changed.', not_found: 'That is not here any more. Nothing changed.', already: 'That was asked already. Nothing changed.',
  staff: 'He works here now, so he can\'t be banned. Take his role away first. Nothing changed.', own: 'You can\'t decide this one. A different admin must. Nothing changed.',
  gone: 'That was decided, taken back or ended already. Nothing changed.'
};
const run = async (schema: z.ZodType<{ id: string }>, request: Request, act: (d: Record<string, string>) => Promise<Answer>, did: string) => {
  const p = schema.safeParse(Object.fromEntries([...(await request.formData())].map(([k, v]) => [k, String(v).slice(0, 400)])));
  if (!p.success) return fail(400, { message: SAY.bad_request });
  let r; try { r = await act(p.data as Record<string, string>); } catch { return fail(503, { message: 'MCSA could not save that. Look at the list to see if it went through.' }); }
  if (!r.ok) return fail(r.reason === 'forbidden' ? 403 : 409, { message: SAY[r.reason] });
  throw redirect(303, `/moderate/bans?did=${did}`);
};
export const actions: Actions = {
  yes: async ({ locals, request }) => { const me = staff(locals); return run(Id, request, (d) => decideBan(me, d.id, true, ''), 'yes'); },
  no: async ({ locals, request }) => { const me = staff(locals); return run(No, request, (d) => decideBan(me, d.id, false, d.note), 'no'); },
  back: async ({ locals, request }) => { const me = staff(locals); return run(Id, request, (d) => withdrawBan(me, d.id), 'back'); },
  end: async ({ locals, request }) => { const me = staff(locals); return run(Id, request, (d) => liftBan(me, d.id), 'end'); },
  look: async ({ locals, request }) => { const me = staff(locals); return run(Look, request, (d) => answerBanLook(me, d.id, d.outcome as 'stays' | 'lifted', d.note), 'look'); }
};
