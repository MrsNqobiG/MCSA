import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isGrootman } from '$lib/server/grootman-rules';
import { limited } from '$lib/server/ratelimit';
import { choicesFor, choose, myChoices } from '$lib/server/staff-choices';

/** X-36 (F404) for grootmen: the same choices as the staff's, on a page of his own. No grootman route reaches a staff page. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/choices');
  setHeaders({ 'cache-control': 'no-store' });
  const me = locals.session.accountId;
  try { const his = await isGrootman(me); return { his, down: false, choices: his ? await myChoices(me, 'grootman') : [] }; } catch { return { his: false, down: true, choices: [] }; }
};
const Form = z.record(z.string().max(60), z.string().max(64));
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, '/signin?next=/grootman/choices');
    const me = locals.session.accountId, p = Form.safeParse(Object.fromEntries(await request.formData())), f = p.success ? p.data : {};
    if (await limited(`groot-choices:${me}`, 30, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved. Try again in an hour.' });
    let ok;
    try {
      if (!(await isGrootman(me))) return fail(403, { message: "You don't walk with anyone, so there is nothing to choose here." });
      ok = await choose(me, choicesFor('grootman').map((c) => ({ id: c.id, wording: f[`words_${c.id}`] ?? '', yes: f[c.id] === 'yes' })), 'grootman');
    } catch { return fail(503, { message: "MCSA didn't answer. Open this page again to see what is saved." }); }
    return ok ? { saved: true } : fail(409, { message: 'These words changed while your page was open. Read them again. Nothing was saved.' });
  }
};
