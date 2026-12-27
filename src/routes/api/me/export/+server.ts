import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { exportData } from '$lib/server/rights';
import { limited } from '$lib/server/ratelimit';
import { refuseUnlessHim } from '$lib/server/confirm';

const Body = z.object({ passphrase: z.unknown() }).catch({ passphrase: undefined }); // its shape is checked in confirm.ts

/** s23 access — "Download your data": everything we hold, as one plain JSON file. SG3: his passphrase first. */
export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const refused = await refuseUnlessHim(locals.session, Body.parse(await request.json().catch(() => null)).passphrase);
  if (refused) return refused;
  if (await limited(`export:${locals.session.accountId}`, 5, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const file = await exportData(locals.session.accountId);
  return new Response(JSON.stringify(file, null, 2), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="mcsa-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      'x-mcsa-not-opened': String(file.entriesWeCouldNotOpen), // the page says so: the file itself goes straight to his phone
      'x-mcsa-lost-for-good': String(file.entriesLostForGood),
      'cache-control': 'no-store'
    }
  });
};
