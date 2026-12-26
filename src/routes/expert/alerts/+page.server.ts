import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { worriesUnheard } from '$lib/server/worried';
import { addDevice, devicesOf, pushPublicKey, removeDevice, testDevice, unreachable } from '$lib/server/staff-push';
import { hasPhone, savePhone, smsOn } from '$lib/server/staff-sms';
import { limited } from '$lib/server/ratelimit';

// plain forms: the app's own code is not loaded here
export const csr = false;

/** SG4 — where an on-call expert, a backup or an admin turns alerts on for his own phones, tests them and removes them. */
const staff = (locals: App.Locals) => requireStaff(locals, ['expert', 'admin'], 'verified expert or admin role');
const idOf = async (request: Request) => { const id = String((await request.formData()).get('id') ?? ''); return /^[0-9a-f-]{36}$/i.test(id) ? id : null; };
const parse = (v: unknown) => { try { return JSON.parse(String(v)) as unknown; } catch { return null; } };

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  const me = staff(locals);
  setHeaders({ 'cache-control': 'no-store' });
  return {
    key: pushPublicKey(), devices: await devicesOf(me.accountId), back: me.role === 'admin' ? '/admin' : '/expert',
    unreachable: me.role === 'admin' ? await unreachable() : null,
    unheard: me.role === 'admin' ? await worriesUnheard() : null,
    sms: smsOn() ? { saved: await hasPhone(me.accountId) } : null
  };
};

export const actions: Actions = {
  add: async ({ locals, request }) => {
    const me = staff(locals);
    const form = await request.formData();
    const r = await addDevice(me.accountId, { subscription: parse(form.get('subscription')), old: form.get('old'), userAgent: request.headers.get('user-agent') ?? '' });
    if (r === 'too_many') return fail(400, { message: 'You already have five phones here. Remove one first.' });
    return r === 'added' ? { done: 'Added. Now press "Send a test" and check that it shows.' } : fail(400, { message: 'This browser cannot be used for alerts. Use Chrome, Firefox or Safari.' });
  },
  remove: async ({ locals, request }) => {
    const me = staff(locals);
    const id = await idOf(request);
    return id && (await removeDevice(me.accountId, id)) ? { done: 'Removed. That phone gets no more alerts.' } : fail(400, { message: 'That phone is not on your list any more.' });
  },
  test: async ({ locals, request }) => {
    const me = staff(locals);
    const id = await idOf(request);
    if (!id) return fail(400, { message: 'Bad request.' });
    if (await limited(`alert-test:${me.accountId}`, 10, 10 * 60 * 1000)) return fail(429, { message: 'Too many tests. Wait ten minutes.' });
    return (await testDevice(me.accountId, id)) ? { done: 'Test sent. It should show on that phone within a minute. Then open this page again: the line under the phone says whether it showed.' }
      : fail(502, { message: 'The test did not go out. Try again. If it keeps failing, remove this phone and add it again.' });
  },
  phone: async ({ locals, request }) => {
    const me = staff(locals);
    return (await savePhone(me.accountId, String((await request.formData()).get('phone') ?? '').slice(0, 30))) ? { done: 'Saved.' } : fail(400, { message: 'That is not a South African cell number.' });
  }
};
