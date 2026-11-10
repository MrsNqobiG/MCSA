import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireStaff } from '$lib/server/authz';
import { credentialFile } from '$lib/server/experts';
import { auditEvent } from '$lib/server/audit';

/**
 * A credential document, for VERIFICATION STAFF only (moderator | admin), never cached, never
 * inline-executable, and every read is a logged privileged access (Data-Lifecycle type 7).
 */
export const GET: RequestHandler = async ({ locals, params }) => {
  const me = requireStaff(locals, ['moderator', 'admin'], 'verification staff role');
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw error(404, 'not found');
  const f = await credentialFile(params.id);
  if (!f) throw error(404, 'not found');
  await auditEvent(me.accountId, 'credential.viewed', { credentialId: params.id.toLowerCase() });
  return new Response(new Uint8Array(f.bytes), {
    headers: {
      'content-type': f.mime,
      'content-disposition': 'inline; filename="credential"', // never the original name
      'cache-control': 'no-store',
      'content-security-policy': "default-src 'none'; sandbox"
    }
  });
};
