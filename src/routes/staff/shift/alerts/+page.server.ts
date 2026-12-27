import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { addDevice, devicesOf, pushPublicKey, removeDevice, testDevice } from '$lib/server/staff-push';
import { KINDS, LINE, saveSettings, settingsOf } from '$lib/server/moderator-alerts';
import { limited } from '$lib/server/ratelimit';

// plain page: the app's own code is not loaded here
export const csr = false;

/** MD-24 (L979). His own phones and his own settings only. */
const mod = (locals: App.Locals) => requireStaff(locals, ['moderator', 'admin'], 'moderator role').accountId;
const hourOf = z.number().int().min(0).max(23).nullable(), Choices = z.object({ kinds: z.array(z.enum(KINDS)).max(3), from: hourOf, to: hourOf });
const LOST = 'MCSA could not save that. Try again.';
const idOf = (f: FormData) => { const id = String(f.get('id') ?? ''); return /^[0-9a-f-]{36}$/i.test(id) ? id : null; };
const parse = (v: unknown) => { try { return JSON.parse(String(v)) as unknown; } catch { return null; } };
const hour = (v: FormDataEntryValue | null) => (v === null || v === '' ? null : Number(v));

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = mod(locals);
  try { return { key: pushPublicKey(), line: LINE, down: false, devices: await devicesOf(me), set: await settingsOf(me) }; }
  catch { return { key: null, line: LINE, down: true, devices: [], set: { kinds: [], from: null, to: null } }; }
};
export const actions: Actions = {
  save: async ({ locals, request }) => {
    const me = mod(locals), f = await request.formData(), from = hour(f.get('from')), to = hour(f.get('to')), kinds = f.getAll('kind').map(String);
    const p = Choices.safeParse({ kinds, from, to }); let ok; try { ok = p.success && (await saveSettings(me, p.data)); } catch { return fail(503, { message: LOST, kept: { kinds, from, to } }); }
    return ok ? { done: 'Saved.' } : fail(400, { message: 'For quiet hours, pick two different times, or none at all. Nothing was saved.', kept: { kinds, from, to } });
  },
  add: async ({ locals, request }) => {
    const me = mod(locals), f = await request.formData(); let r;
    try { r = await addDevice(me, { subscription: parse(f.get('subscription')), old: f.get('old'), userAgent: request.headers.get('user-agent') ?? '' }); } catch { return fail(503, { message: LOST }); }
    if (r === 'too_many') return fail(400, { message: 'You already have five phones here. Remove one first.' });
    return r === 'added' ? { done: 'Added. Now press "Send a test" and check that it shows.' } : fail(400, { message: 'This browser cannot be used for alerts. Use Chrome, Firefox or Safari.' });
  },
  remove: async ({ locals, request }) => {
    const me = mod(locals), id = idOf(await request.formData()); let ok; try { ok = id && (await removeDevice(me, id)); } catch { return fail(503, { message: LOST }); }
    return ok ? { done: 'Removed. That phone gets no more alerts.' } : fail(400, { message: 'That phone is not on your list any more.' });
  },
  test: async ({ locals, request }) => {
    const me = mod(locals), id = idOf(await request.formData()); if (!id) return fail(400, { message: 'That phone is not on your list any more.' });
    if (await limited(`alert-test:${me}`, 10, 10 * 60 * 1000)) return fail(429, { message: 'Too many tests. Wait ten minutes.' });
    return (await testDevice(me, id).catch(() => false)) ? { done: 'Test sent. It should show on that phone within a minute. Then open this page again: the line under the phone says whether it showed.' }
      : fail(502, { message: 'The test did not go out. Try again. If it keeps failing, remove this phone and add it again.' });
  }
};
