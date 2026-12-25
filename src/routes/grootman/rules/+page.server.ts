import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { changedSince, isGrootman, readRules, RULES, rulesRead } from '$lib/server/grootman-rules';
import { limited } from '$lib/server/ratelimit';

/** GM-27 Grootman rules (F158). Any signed-in man may read them; only a grootman is asked to say that he has. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/rules');
  setHeaders({ 'cache-control': 'no-store' });
  const me = locals.session.accountId, [his, read] = await Promise.all([isGrootman(me), rulesRead(me)]);
  return { ...RULES, his, read, changed: read ? changedSince(read.version) : [] };
};

export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, '/signin?next=/grootman/rules');
    const me = locals.session.accountId, p = z.coerce.number().int().min(1).max(9999).safeParse((await request.formData()).get('version'));
    if (await limited(`groot-rules:${me}`, 30, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved. Try again in an hour.' });
    let r: Awaited<ReturnType<typeof readRules>>;
    try { r = p.success ? await readRules(me, p.data) : 'changed'; } catch { return fail(503, { message: 'MCSA could not save that. Try again.' }); }
    if (r === 'changed') return fail(409, { message: 'The rules changed while this page was open. Here they are now.' });
    if (r === 'not_grootman') return fail(403, { message: "You don't walk with anyone, so there is nothing to say here." });
    return { done: true };
  }
};
