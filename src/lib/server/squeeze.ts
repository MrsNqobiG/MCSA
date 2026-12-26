import { gzip } from 'node:zlib';
import { promisify } from 'node:util';

/**
 * L841: pages and lists went out of the built server uncompressed; only the files made at build time were packed. He pays for that.
 *
 * Only what is the same for everybody is packed. How small a packed answer gets says something about what is in it, so an attacker
 * who can put words of his own into a man's page and watch its size can guess the rest (the BREACH attack). So a signed-in man (or one
 * we could not tell) gets packed only what holds nothing of his: a page with no server load, or an answer that itself says it is public.
 * Nothing on the paths below, which can hold a man's codes or a staff page; and never the help route, which must not depend on one more step.
 */
const LEAVE = /^\/(help|crisis|api\/crisis|recover|mfa|goodbye|privacy|admin|expert|verify|moderate|review|care)(\/|$)/;
const WORDS = /^(text\/(html|plain|css)|application\/(json|manifest\+json)|image\/svg\+xml)\b/i;
const SMALL = 1000; // under one network packet there is nothing to win
const pack = promisify(gzip);

/** Pages drawn without anything from the server: no load of their own, none in a layout above them. Read from the files, so a page that
 *  gets a server load drops off by itself. '/' has one, but it reads only the address (tests/unit/squeeze.test.ts holds it to that). */
const at = (files: Record<string, unknown>) => Object.keys(files).map((f) => f.slice('/src/routes'.length, f.lastIndexOf('/')));
const LOADS = at(import.meta.glob('/src/routes/**/+page.server.ts')), ABOVE = at(import.meta.glob('/src/routes/**/+layout.server.ts'));
export const SAME_FOR_ALL = new Set(at(import.meta.glob('/src/routes/**/+page.svelte'))
  .filter((p) => (p === '' || !LOADS.includes(p)) && !ABOVE.some((d) => p === d || p.startsWith(d + '/'))).map((p) => p || '/'));

type Ask = { url: URL; request: Request; route?: { id: string | null } };
type Who = { session: unknown; sessionUnknown?: boolean };

const takesGzip = (h: string | null) => (h ?? '').split(',').some((p) => /^\s*gzip\s*(;|$)/i.test(p) && !/;\s*q=0(\.0*)?\s*$/i.test(p));

export async function squeeze({ url, request, route }: Ask, who: Who, r: Response): Promise<Response> {
  const h = r.headers, cache = h.get('cache-control') ?? '';
  if (request.method !== 'GET' || r.status !== 200 || !r.body || LEAVE.test(url.pathname)) return r;
  if ((who.session || who.sessionUnknown) && !/\bpublic\b/i.test(cache) && !SAME_FOR_ALL.has(route?.id ?? '')) return r;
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
