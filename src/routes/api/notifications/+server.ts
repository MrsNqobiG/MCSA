import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listNotifications, markAllRead } from '$lib/server/notifications';

/** A26 — his own notifications (GET) and "Mark all read" (POST). No push, no polling from the client. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, notifications: await listNotifications(locals.session.accountId) });
};

export const POST: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, marked: await markAllRead(locals.session.accountId) });
};
