import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { OPEN_DAYS, REASON_MOST, askSupervision, waiting } from '$lib/server/approvals';
import { takeSupervision, whoSupervises } from '$lib/server/supervision';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** N48 (F267): who supervises the professionals. The second admin says yes on /admin/approvals. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), base = { did: url.searchParams.get('did'), most: REASON_MOST, days: OPEN_DAYS };
  try { return { ...base, down: false, lead: await whoSupervises(), waits: (await waiting(me)).filter((w) => w.kind === 'supervision').map((w) => w.about) }; } catch { return { ...base, down: true, lead: null, waits: [] }; }
};
const why = z.string().trim().min(1).max(REASON_MOST), Ask = z.object({ handle: z.string().trim().min(1).max(60), reason: why, agreed: z.literal('on') });
const DOWN = 'MCSA could not save that. Open this page again to see if it went through.';
const SAY: Record<string, string> = { no_such: 'No checked professional has that name in the app. Nothing was asked.', already: 'Somebody has asked for this already. It waits for a different admin.', taken: 'Somebody has this job. Take it away first.', forbidden: 'You are not an admin any more, so nothing changed.' };
export const actions: Actions = {
  ask: async ({ locals, request }) => {
    const me = admin(locals), f = Object.fromEntries(await request.formData()), kept = { handle: String(f.handle ?? '').slice(0, 60), reason: String(f.reason ?? '').slice(0, 400) }, p = Ask.safeParse(f);
    if (!p.success) return fail(400, { kept, message: 'Give the name in the app and why, and tick that the person said yes. Nothing was asked.' });
    let r; try { r = await askSupervision(me, p.data.handle, p.data.reason); } catch { return fail(503, { kept, message: DOWN }); }
    if (!r.ok) return fail(409, { kept, message: SAY[r.reason] ?? DOWN }); throw redirect(303, '/admin/supervision?did=asked');
  },
  take: async ({ locals, request }) => {
    const me = admin(locals), raw = Object.fromEntries(await request.formData()), take = String(raw.reason ?? '').slice(0, 1000), p = z.object({ reason: why }).safeParse(raw); if (!p.success) return fail(400, { take, message: 'Write why first. Nothing changed.' });
    let r; try { r = await takeSupervision(me, p.data.reason); } catch { return fail(503, { take, message: DOWN }); }
    if (r !== 'ok') return fail(409, { message: 'Nobody has this job any more. Nothing changed.' }); throw redirect(303, '/admin/supervision?did=taken');
  }
};
