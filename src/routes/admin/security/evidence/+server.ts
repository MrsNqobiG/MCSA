import { error } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { requireStaff } from '$lib/server/authz';
import { exportEvidence } from '$lib/server/security/evidence';

/**
 * S6 — the evidence file, for admins only (server-side). A plain form POST (CSRF-checked by SvelteKit) with a range and
 * a typed reason; the answer is the JSON file itself, never cached. Verify it with: node tools/verify-evidence.mjs <file>.
 */
const Body = z.object({ from: z.string().min(1).max(40), to: z.string().min(1).max(40), reason: z.string().max(200) });

export const POST: RequestHandler = async ({ locals, request }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  const parsed = Body.safeParse(Object.fromEntries(await request.formData()));
  if (!parsed.success) throw error(400, 'A range (from, to) and a reason are needed.');
  if (await limited(`evidence:${me.accountId}`, 20, 60 * 60 * 1000)) throw error(429, 'Too many exports. Try again within the hour.');
  let pack;
  try {
    pack = await exportEvidence(me, { from: new Date(parsed.data.from), to: new Date(parsed.data.to), why: parsed.data.reason });
  } catch (e) {
    throw error(400, e instanceof Error ? e.message : 'The export could not be made.');
  }
  return new Response(JSON.stringify(pack, null, 1), {
    headers: { 'content-type': 'application/json', 'content-disposition': `attachment; filename="mcsa-audit-evidence-${pack.range.from.slice(0, 10)}.json"`, 'cache-control': 'no-store' }
  });
};
