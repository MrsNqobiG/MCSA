import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { reportsWaiting } from '$lib/server/transparency';
import { NAME_HOURS, OPEN_DAYS, REASON_MOST, approve, askName, askRole, decided, decline, waiting, withdraw, type No } from '$lib/server/approvals';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');

/** AD-02 (F188). Admins only; who may decide what is checked in approvals.ts and by the database. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), base = { most: REASON_MOST, days: OPEN_DAYS, hours: NAME_HOURS, did: url.searchParams.get('did') };
  try { return { ...base, down: false, waiting: await waiting(me), decided: await decided(me), reports: await reportsWaiting() }; } catch { return { ...base, down: true, waiting: [], decided: [], reports: 0 }; }
};
const why = z.string().trim().min(1).max(REASON_MOST), Id = z.object({ id: z.uuid() });
const Role = z.object({ handle: z.string().trim().min(1).max(60), role: z.enum(['moderator', 'admin']), reason: why, agreed: z.literal('on') });
const Name = z.object({ mark: z.string().trim().regex(/^[0-9a-f]{6}$/i), reason: why }), Decline = Id.extend({ note: why });
const SAY: Record<No['reason'], string> = {
  forbidden: 'You are not an admin any more, so nothing changed.', bad_reason: 'Write why first. Nothing changed.', already: 'Somebody has asked for this already. It is in the list below.',
  no_such: 'Nobody like that was found. For a role, he must have an account and no staff role yet. For a mark, copy the six letters and numbers from the log.',
  gone: 'This can\'t be decided any more: it ran out, it was decided or taken back, or something changed since it was asked. Nothing changed.',
  own_request: 'You can\'t decide your own request. A different admin must.', about_you: 'You can\'t decide this one. A different admin must.', taken: 'Somebody supervises the professionals already. Take that away first. Nothing changed.'
};
const DOWN = 'MCSA could not save that. Look at the lists below to see if it went through.';
const text = async (r: Request) => Object.fromEntries([...(await r.formData())].map(([k, v]) => [k, String(v).slice(0, 400)])) as Record<string, string>;
const end = async (run: () => Promise<{ ok: true } | No>, did: string, kept: Record<string, string> = {}) => {
  let r; try { r = await run(); } catch { return fail(503, { message: DOWN, kept }); }
  if (!r.ok) return fail(409, { message: SAY[r.reason], kept });
  throw redirect(303, `/admin/approvals?did=${did}`);
};
export const actions: Actions = {
  role: async ({ locals, request }) => {
    const me = admin(locals), kept = await text(request), p = Role.safeParse(kept);
    return p.success ? end(() => askRole(me, p.data.handle, p.data.role, p.data.reason), 'asked', kept) : fail(400, { kept, message: 'Give his name in the app, the role and why, and tick that he said yes. Nothing was asked.' });
  },
  name: async ({ locals, request }) => {
    const me = admin(locals), kept = await text(request), p = Name.safeParse(kept);
    return p.success ? end(() => askName(me, p.data.mark, p.data.reason), 'asked', kept) : fail(400, { kept, message: 'Copy the mark from the log (six letters and numbers) and write why. Nothing was asked.' });
  },
  yes: async ({ locals, request }) => { const me = admin(locals), p = Id.safeParse(await text(request)); return p.success ? end(() => approve(me, p.data.id), 'yes') : fail(400, { kept: {}, message: SAY.gone }); },
  no: async ({ locals, request }) => { const me = admin(locals), p = Decline.safeParse(await text(request)); return p.success ? end(() => decline(me, p.data.id, p.data.note), 'no') : fail(400, { kept: {}, message: 'Write why not first. Nothing changed.' }); },
  back: async ({ locals, request }) => { const me = admin(locals), p = Id.safeParse(await text(request)); return end(async () => (p.success && (await withdraw(me, p.data.id)) ? { ok: true } : { ok: false, reason: 'gone' }), 'back'); }
};
