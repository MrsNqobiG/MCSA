import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { storeCheckin } from '$lib/server/checkin';

const Body = z.object({ moodId: z.string().max(16) });

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  const res = await storeCheckin(locals.session.accountId, parsed.data.moodId);
  return json(res, { status: res.ok ? 200 : res.reason === 'consent_required' ? 403 : 400 });
};
