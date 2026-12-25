import type { PageServerLoad } from './$types';
import tour from '../../../../config/applicant-tour.v0.json';
import { requireApplicant } from '$lib/server/authz';

// no code of the app is loaded here: the stops are links
export const csr = false;
/** X-39 (F235) — made-up content only, from the config file. Nothing is read from a store. */
export const load: PageServerLoad = async ({ locals, url }) => {
  requireApplicant(locals);
  const most = tour.stops.length, asked = Math.trunc(Number(url.searchParams.get('stop'))), at = Math.min(most, Math.max(1, asked || 1));
  return { at, most, stop: tour.stops[at - 1] };
};
