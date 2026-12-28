import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { addPhone, myReminders, removePhone, saveTimes, testPhone } from '$lib/server/my-reminders';

/** F392 (MS-26, N32): the one line on his own phone: turned on, its time, his quiet hours, a test, and off again. */
const Time = z.string().max(5), H = z.string().regex(/^[0-9a-f]{64}$/);
const Body = z.discriminatedUnion('do', [
  z.object({ do: z.literal('add'), subscription: z.unknown(), at: Time, from: Time, to: Time }),
  z.object({ do: z.literal('times'), at: Time, from: Time, to: Time }),
  z.object({ do: z.literal('remove'), h: H }),
  z.object({ do: z.literal('test'), h: H })
]);
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, ...(await myReminders(locals.session.accountId)) }, { headers: { 'cache-control': 'no-store' } });
};
export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const me = locals.session.accountId, p = Body.safeParse(await request.json().catch(() => null));
  if (!p.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  // turning it off is never refused for pressing too often
  if (p.data.do !== 'remove' && await limited(`reminders:${p.data.do}:${me}`, p.data.do === 'test' ? 5 : 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  if (p.data.do === 'remove') await removePhone(me, p.data.h);
  else if (p.data.do === 'test') { if (!(await testPhone(me, p.data.h))) return json({ ok: false, reason: 'not_sent' }, { status: 502 }); }
  else {
    const r = p.data.do === 'add' ? await addPhone(me, p.data.subscription, p.data, request.headers.get('user-agent') ?? '') : await saveTimes(me, p.data);
    if (!r.ok) return json(r, { status: 409 });
  }
  return json({ ok: true, ...(await myReminders(me)) });
};
