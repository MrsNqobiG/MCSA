import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { countOpen, listed, wasHere } from '$lib/server/partners';
import { pagesOf } from '$lib/server/http';
import { partnerEvents } from '$lib/server/events';
import { LESSONS_PAGE, partnerLessons } from '$lib/server/pro-lessons';

/** N122 (F268): one listing, for anybody. Opening it adds one to a total, with nothing about who. */
export const GET: RequestHandler = async ({ params, url }) => {
  const [partner] = await listed(params.id), headers = { 'cache-control': 'private, no-store' };
  if (!partner) return json({ gone: await wasHere(params.id) }, { status: 404, headers });
  const pages = pagesOf(url), most = LESSONS_PAGE * pages, [lessons, talks] = await Promise.all([partnerLessons(partner.id, false, most + 1), partnerEvents(partner.id)]); if (pages === 1) void countOpen(partner.id, partner.id); // "Show older" is not a new visit
  return json({ partner, lessons: lessons.slice(0, most), next: lessons.length > most ? pages + 1 : null, talks }, { headers });
};
