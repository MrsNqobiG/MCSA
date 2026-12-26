import type { PageServerLoad } from './$types';
import { liveLessons } from '$lib/server/pro-lessons';

/** F245: lessons by professionals, open to everybody. A fault says so. */
export const load: PageServerLoad = async () => {
  try { return { down: false, list: (await liveLessons()).map(({ id, title, by, partner, minutes }) => ({ id, title, by, partner, minutes })) }; } catch { return { down: true, list: [] }; }
};
