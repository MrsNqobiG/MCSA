import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { detailsDoor, openDetails } from '$lib/server/share-details';
import { sharedWith } from '$lib/server/tool-share';

// plain forms: the app's own code is not loaded here
export const csr = false;

/**
 * F155 (N28) — the professional opens the name and area a man chose to share for a confirmed booking. Loading the page opens
 * nothing: only Open does, and each opening is counted and logged by the store before a word is shown. One answer for every "no".
 */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const WHY: Record<string, string> = {
  none: 'There is nothing you can open here. He may have stopped sharing, or the booking has changed.',
  held: 'You cannot open this now: your reads are held for review by an admin.',
  lockdown: 'You cannot open this now: reading is paused for every staff account (a security lockdown).',
  paused: 'You have opened many of these in the last hour, so they are paused for you for now. Your help requests are not affected. Try again later.',
  try_later: 'This could not be opened just now. Nothing was shown. Try again in a moment.'
};

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals);
  try {
    const man = await detailsDoor(me.accountId, params.id); if (!man) return { state: 'none', tools: null };
    // F430 (PR-24): his tool count, only if he sent this professional one and has not stopped it. That is a yes of its own.
    const tools = await sharedWith(me.accountId).then((all) => all.find((s) => s.man === man)?.id ?? null, () => null);
    return { state: 'ready', tools };
  } catch { return { state: 'down', tools: null }; }
};

export const actions: Actions = {
  default: async ({ locals, params }) => {
    const me = expert(locals);
    try {
      const r = await openDetails(me.accountId, params.id);
      return r.ok ? { name: r.name, area: r.area, since: r.since } : fail(r.reason === 'none' ? 404 : 423, { message: WHY[r.reason] });
    } catch { return fail(503, { message: WHY.try_later }); }
  }
};
