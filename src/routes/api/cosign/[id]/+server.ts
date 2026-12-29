import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { stopSharing } from '$lib/server/grootman';
import { takeBackAsk } from '$lib/server/plan-backers';
import { stopWeekly } from '$lib/server/weekly-ask';
import { limited } from '$lib/server/ratelimit';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** F12 — he deleted a Plan on his phone, so the copy he shared (with a brother or his grootman), and a weekly check-in he asked for (F435), go too. Only his own. */
export const DELETE: RequestHandler = async ({ locals, params }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const me = locals.session.accountId, id = params.id ?? '';
  if (await limited(`cosign:${me}`, 30, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  if (!UUID.test(id) || !((await takeBackAsk(me, id)) || (await stopWeekly(me, id)) || (await stopSharing(me, id)))) return json({ ok: false, reason: 'not_found' }, { status: 404 });
  return json({ ok: true });
};
