import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions } from './$types';
import directory from '$lib/generated/directory.json';
import { WHAT, type What } from '$lib/directory-problem-says';
import { MOST_AN_HOUR, reportProblem } from '$lib/server/directory-problems';
import { limited } from '$lib/server/ratelimit';

/** L838 (HP-32): no account, and nothing about him is kept. The address is only for the limit, which stores a scrambled key, never the address. */
const Said = z.object({ what: z.enum(Object.keys(WHAT) as [What, ...What[]]) });
export const actions: Actions = { problem: async ({ params, request, getClientAddress }) => {
  const entry = (directory.records as { id: string; organisation: string; status: string }[]).find((r) => r.id === params.id && r.status !== 'dead'); if (!entry) throw error(404, 'Service not found');
  const p = Said.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: 'Nothing was sent. Pick what is wrong first.' });
  try {
    if (await limited(`directory-problem:${getClientAddress()}`, MOST_AN_HOUR, 60 * 60 * 1000)) return fail(429, { message: 'Nothing was sent. Too many reports came from this connection. Try again in an hour.' });
    await reportProblem(entry, p.data.what);
  } catch { return fail(503, { message: 'Nothing was sent. MCSA could not save it. Press it again in a moment.' }); }
  throw redirect(303, '?reported');
} };
