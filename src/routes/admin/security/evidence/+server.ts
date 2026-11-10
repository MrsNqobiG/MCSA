import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireStaff } from '$lib/server/authz';
import { exportEvidence } from '$lib/server/security/evidence';

/**
 * S6 — the evidence file, for admins only (server-side). A plain form POST (CSRF-checked by SvelteKit) with a range and
 * a typed reason; the answer is the JSON file itself, never cached. Verify it with: node tools/verify-evidence.mjs <file>.
 */
export const POST: RequestHandler = async ({ locals, request }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  const form = await request.formData();
  const from = new Date(String(form.get('from') ?? ''));
  const to = new Date(String(form.get('to') ?? ''));
  let pack;
  try {
    pack = await exportEvidence(me, { from, to, why: String(form.get('reason') ?? '') });
  } catch (e) {
    throw error(400, e instanceof Error ? e.message : 'The export could not be made.');
  }
  return new Response(JSON.stringify(pack, null, 1), {
    headers: { 'content-type': 'application/json', 'content-disposition': `attachment; filename="mcsa-audit-evidence-${pack.range.from.slice(0, 10)}.json"`, 'cache-control': 'no-store' }
  });
};
