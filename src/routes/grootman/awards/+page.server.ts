import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { grootAwards, suggestForGrootmen } from '$lib/server/grootman-awards';
import { limited } from '$lib/server/ratelimit';

/** GM-28 (F252). His own award and his own suggestions, never anybody else's. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/awards');
  setHeaders({ 'cache-control': 'no-store' });
  try { return { down: false as const, ...(await grootAwards(locals.session.accountId)) }; } catch { return { down: true as const, running: false, groot: false, mine: [], next: '', names: [], men: [] }; }
};
const Picks = z.object({ who: z.array(z.string().max(64)).max(100), name: z.array(z.string().max(120)).max(100) });
const SAY = { off: 'The awards are not running right now. Nothing was saved.', nobody: 'There is nobody you can suggest for any more. Nothing was saved.', twice: 'Something went wrong with that list. Load this page again.' };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, '/signin?next=/grootman/awards');
    const me = locals.session.accountId, f = await request.formData(), p = Picks.safeParse({ who: f.getAll('who'), name: f.getAll('name') });
    if (!p.success || p.data.who.length !== p.data.name.length) return fail(400, { message: SAY.twice });
    const list = p.data.who.map((handle, i) => ({ handle, name: p.data.name[i] })).filter((x) => x.name), kept = Object.fromEntries(list.map((x) => [x.handle, x.name]));
    try {
      if (await limited(`grootman-awards:${me}`, 30, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved. Try again in an hour.', kept });
      const r = await suggestForGrootmen(me, list); if (!r.ok) return fail(409, { message: SAY[r.reason], kept });
      return { done: r.skipped ? 'Saved. Some were left out: that man or that name is no longer in the awards.' : 'Saved. You can change them until the month ends.' };
    } catch { return fail(503, { message: 'MCSA could not save that. Your picks are still here. Try again in a moment.', kept }); }
  }
};
