import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { liveLessons, type Read } from '$lib/server/pro-lessons';

export const load: PageServerLoad = async ({ params }) => {
  let l: Read | undefined; try { [l] = await liveLessons(params.id); } catch { return { l: null }; }
  if (!l) throw error(404, 'This lesson is not up any more. Its author may be changing it.'); return { l };
};
