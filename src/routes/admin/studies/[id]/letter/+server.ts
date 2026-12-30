import { error, type RequestHandler } from '@sveltejs/kit';
import { requireStaff } from '$lib/server/authz';
import { openLetter } from '$lib/server/study-letter';

const EXT: Record<string, string> = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };
/** RS-02 (F400): the ethics letter, for an admin. Saved as a file, never shown inside the app; each opening is written down. */
export const GET: RequestHandler = async ({ locals, params }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  let r; try { r = await openLetter(me, params.id ?? ''); } catch { throw error(503, 'The letter could not be opened. Go back and try again in a moment.'); }
  if (!r) throw error(404, 'There is no letter here.');
  return new Response(new Uint8Array(r.file), { headers: { 'content-type': r.mime, 'content-disposition': `attachment; filename="ethics-letter.${EXT[r.mime]}"`, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" } });
};
