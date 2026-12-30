import type { PageServerLoad } from './$types';
import { pagesOf } from '$lib/server/http';
import { LESSONS_PAGE, liveLessons } from '$lib/server/pro-lessons';

/** F245: lessons by professionals, open to everybody. A fault says so. `next`: how many pages to ask for when there are older ones (F489). */
export const load: PageServerLoad = async ({ url }) => {
  const pages = pagesOf(url), most = LESSONS_PAGE * pages;
  try {
    const all = await liveLessons(undefined, most + 1);
    return { down: false, next: all.length > most ? pages + 1 : null, list: all.slice(0, most).map(({ id, title, by, partner, minutes }) => ({ id, title, by, partner, minutes })) };
  } catch { return { down: true, next: null, list: [] }; }
};
