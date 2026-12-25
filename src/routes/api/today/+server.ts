import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { today } from '$lib/server/today';

/** F31 — the Today card on Home (GET): his own open things. His own only; nobody else can ask for them. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, items: await today(locals.session.accountId, locals.session.role) });
};
