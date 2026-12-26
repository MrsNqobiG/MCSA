import { gzip } from 'node:zlib';
import { promisify } from 'node:util';

/**
 * L841: pages and lists went out of the built server uncompressed; only the files made at build time were packed. He pays for that.
 *
 * Only what is the same for everybody is packed. How small a packed answer gets says something about what is in it, so an attacker
 * who can put words of his own into a man's page and watch its size can guess the rest (the BREACH attack). So: nothing for a signed-in
 * man (or when we could not tell), unless the answer itself says it is public; nothing on the paths below, which can hold a man's
 * codes or a staff page; and never the help route, which must not depend on one more step.
 */
const LEAVE = /^\/(help|crisis|api\/crisis|recover|mfa|goodbye|privacy|admin|expert|verify|moderate|review|care)(\/|$)/;
const WORDS = /^(text\/(html|plain|css)|application\/(json|manifest\+json)|image\/svg\+xml)\b/i;
const SMALL = 1000; // under one network packet there is nothing to win
const pack = promisify(gzip);

type Ask = { url: URL; request: Request };
type Who = { session: unknown; sessionUnknown?: boolean };

const takesGzip = (h: string | null) => (h ?? '').split(',').some((p) => /^\s*gzip\s*(;|$)/i.test(p) && !/;\s*q=0(\.0*)?\s*$/i.test(p));

export async function squeeze({ url, request }: Ask, who: Who, r: Response): Promise<Response> {
  const h = r.headers, cache = h.get('cache-control') ?? '';
  if (request.method !== 'GET' || r.status !== 200 || !r.body || LEAVE.test(url.pathname)) return r;
  if ((who.session || who.sessionUnknown) && !/\bpublic\b/i.test(cache)) return r;
  if (h.has('content-encoding') || /no-transform/i.test(cache) || !WORDS.test(h.get('content-type') ?? '') || !takesGzip(request.headers.get('accept-encoding'))) return r;

  const plain = Buffer.from(await r.arrayBuffer());
  const headers = new Headers(h);
  let body: Uint8Array<ArrayBuffer> = plain;
  if (plain.length >= SMALL) {
    const packed = await pack(plain).catch(() => null); // if packing fails he gets the plain page
    if (packed) {
      body = packed;
      headers.set('content-encoding', 'gzip');
      headers.set('content-length', String(packed.length));
      headers.set('vary', h.get('vary') ? `${h.get('vary')}, Accept-Encoding` : 'Accept-Encoding');
      const tag = h.get('etag');
      if (tag && !tag.startsWith('W/')) headers.set('etag', 'W/' + tag); // the same words, no longer the same bytes
    }
  }
  return new Response(body, { status: r.status, statusText: r.statusText, headers });
}
