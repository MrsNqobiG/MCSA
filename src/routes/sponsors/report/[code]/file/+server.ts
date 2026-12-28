import { error, type RequestHandler } from '@sveltejs/kit';
import { limited } from '$lib/server/ratelimit';
import { readReport } from '$lib/server/sponsor-report';
import { quarterName } from '$lib/quarter';
import { LINES, say, HUDDLES_FROM, WHY_HIDDEN } from '$lib/sponsor-report-says';

/** SP-05 (F368): the same totals as a text file. Nothing is in it that the page does not show. */
export const GET: RequestHandler = async ({ params, getClientAddress }) => {
  if (await limited(`sponsor-report:${getClientAddress()}`, 60, 60 * 60 * 1000)) throw error(429, 'Too many tries. Wait an hour.');
  let r; try { r = await readReport((params.code ?? '').slice(0, 80)); } catch { throw error(503, 'The file could not be made. Try again in a moment.'); } if (!r) throw error(404, 'This link does not work, or not any more.');
  const text = [`Men's Conference SA: report for ${r.sponsor}`, quarterName(r.quarter), '', ...LINES.map(([k, label]) => `${label}: ${say(r[k])}`), '', 'Numbers are rounded down to the nearest 10. MCSA never shares who joined.', WHY_HIDDEN, HUDDLES_FROM, 'These numbers do not say why a man had a session, or if it helped.', ''].join('\r\n');
  return new Response(text, { headers: { 'content-type': 'text/plain; charset=utf-8', 'content-disposition': `attachment; filename="mcsa-report-${r.quarter}.txt"`, 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' } });
};
