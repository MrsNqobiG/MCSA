import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { liveLessons, type Read } from '$lib/server/pro-lessons';
import { aimsFirst } from '$lib/server/aims';
import { countOpen } from '$lib/server/partners';

export const load: PageServerLoad = async ({ params, locals }) => {
  let l: Read | undefined; try { [l] = await liveLessons(params.id); } catch { return { l: null, aims: [] }; }
  if (!l) throw error(404, 'This lesson is not up any more. Its author may be changing it.'); if (l.partnerId) void countOpen(l.partnerId, l.id); 
  // F453: his own picks go to him alone, and only for a goal that asks. If they can't be read, the plain list still works
  const asks = l.goals.some((g) => g.includes('[aim]')); return { l, aims: asks ? await aimsFirst(locals.session?.accountId ?? null).catch(() => aimsFirst(null)) : [] };
};
