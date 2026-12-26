/**
 * L884: how big may what he sends be? The server itself stops at BODY_SIZE_LIMIT (Dockerfile), which has to let a professional's paper of 5 MB
 * through. Everything else stays at 1 MB, here. The size is nearly always said in front; when it is not, no more than the limit is read.
 */
const MOST = 1024 * 1024;
const PAPERS = '/api/expert/credentials'; // checks its own size, after who is asking

/** The request to go on with, or null: too big, and what is still coming has been thrown away (L48: an unread body resets his connection). */
export async function capped(request: Request, path: string): Promise<Request | null> {
  if (!request.body || path === PAPERS) return request;
  const said = request.headers.get('content-length');
  if (said !== null && Number(said) <= MOST) return request;
  const parts: Uint8Array[] = []; let size = 0;
  try {
    for (const r = request.body.getReader(); ;) {
      const { done, value } = await r.read();
      if (done) break;
      size += value.length;
      if (said === null && size <= MOST) parts.push(value); else parts.length = 0;
    }
  } catch { return null; } // the server's own limit, or he is gone
  if (said !== null || size > MOST) return null;
  return new Request(request.url, { method: request.method, headers: request.headers, body: Buffer.concat(parts), signal: request.signal });
}
