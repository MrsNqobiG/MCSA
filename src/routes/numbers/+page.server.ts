import type { PageServerLoad } from './$types';
import map from '../../../config/brotherhood-map.v0.json';
import sessions from '../../../config/booking-followups.v0.json';
import { LEAST } from '$lib/server/transparency';

/** N77 (F242): how our numbers are made. Every number on the page is the one the app works with, read here and never typed. No man's data, no database. */
export const load: PageServerLoad = () => ({ map: map.minProvinceCount, step: map.roundTo, group: sessions.groupOf, report: LEAST });
