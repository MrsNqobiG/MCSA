import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { countOpen, listed, wasHere } from '$lib/server/partners';
import { partnerEvents } from '$lib/server/events';
import { partnerLessons } from '$lib/server/pro-lessons';

/** N122 (F268): one listing, for anybody. Opening it adds one to a total, with nothing about who. */
export const GET: RequestHandler = async ({ params }) => {
  const [partner] = await listed(params.id), headers = { 'cache-control': 'private, no-store' };
  if (!partner) return json({ gone: await wasHere(params.id) }, { status: 404, headers });
  const [lessons, talks] = await Promise.all([partnerLessons(partner.id), partnerEvents(partner.id)]); void countOpen(partner.id, partner.id); return json({ partner, lessons, talks }, { headers });
};
