import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { today } from '$lib/server/today';
import { askNow } from '$lib/server/study-questions';
import { log } from '$lib/server/log';

/** F31 — the Today card on Home (GET): his own open things. His own only; nobody else can ask for them. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const me = locals.session, ask = askNow(me.accountId).catch(() => { log.warn('study_question_unavailable'); return null; }); // F395: a study never costs him his Today card
  return json({ ok: true, items: await today(me.accountId, me.role), ask: await ask });
};
