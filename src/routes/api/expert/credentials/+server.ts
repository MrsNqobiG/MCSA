import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { addCredential, CREDENTIAL_KINDS, MAX_CREDENTIAL_BYTES, type CredentialKind } from '$lib/server/experts';
import { limited } from '$lib/server/ratelimit';
import { noticeDue } from '$lib/server/staff-notice';
import { isPendingExpert, isStaff } from '$lib/server/authz';

/**
 * E2 — one credential document (multipart: `kind`, `file`). Validated by size, extension, mime
 * AND leading bytes; stored under CREDENTIAL_DIR, never under static/. The response never echoes
 * the file name. Data-Lifecycle type 7.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (!isPendingExpert(locals.session) && !isStaff(locals.session, ['expert'])) return json({ ok: false, reason: 'not_expert' }, { status: 403 });
  if (await limited(`expert-cred:${locals.session.accountId}`, 12, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  if (await noticeDue(locals.session.accountId)) return json({ ok: false, reason: 'notice_first' }, { status: 409 }); // PR-01: he reads what is written down first
  const len = Number(request.headers.get('content-length') ?? 0);
  if (len > MAX_CREDENTIAL_BYTES + 4096) return json({ ok: false, reason: 'bad_size' }, { status: 413 });
  let form: FormData;
  try { form = await request.formData(); } catch { return json({ ok: false, reason: 'bad_request' }, { status: 400 }); }
  const kind = String(form.get('kind') ?? '');
  const file = form.get('file');
  if (!(CREDENTIAL_KINDS as readonly string[]).includes(kind) || !(file instanceof File)) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if (file.size > MAX_CREDENTIAL_BYTES) return json({ ok: false, reason: 'bad_size' }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const res = await addCredential(locals.session.accountId, kind as CredentialKind, file.name, buf);
  return json(res.ok ? { ok: true, kind } : res, { status: res.ok ? 200 : 400 });
};
