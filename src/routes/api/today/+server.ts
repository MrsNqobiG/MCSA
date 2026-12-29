import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { hello, today } from '$lib/server/today';
import { cutsSoon } from '$lib/server/power-cuts';
import { askNow } from '$lib/server/study-questions';
import { log } from '$lib/server/log';

/** F31 — the Today card on Home (GET): his own open things. His own only; nobody else can ask for them. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const me = locals.session, ask = askNow(me.accountId).catch(() => { log.warn('study_question_unavailable'); return null; }); // F395: a study never costs him his Today card
  const hi = hello(me.accountId).catch(() => { log.warn('welcome_back_unavailable'); return ''; });
  const items = await today(me.accountId, me.role);
  // F452 (X-10): every coming cut, for every province. His phone keeps his own: which area he picked never comes here
  const cuts = await cutsSoon().then((all) => all.map((c) => ({ province: c.province, from: c.from })), () => { log.warn('power_cuts_unavailable'); return []; });
  return json({ ok: true, hello: await hi, items, ask: await ask, cuts });
};
