import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { wordings } from '$lib/server/consent-wording';
import { currentConsents, recordConsent } from '$lib/server/identity';
import { limited } from '$lib/server/ratelimit';
import { studiesFor } from '$lib/server/studies';

/** F429: the research switch, with the exact words and their version. Null: MCSA could not read it, so nothing is claimed. */
async function totalsOf(accountId: string) {
  try { const on = (await currentConsents(accountId)).research === true, { wording, version } = wordings().get('research')!; return { on, wording, version }; } catch { return null; }
}
/** ST-10 (F270): the research switch, the studies he can join, and the ones he is in. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const base = { did: url.searchParams.get('did') };
  if (!locals.session) return { ...base, signedIn: false, totals: null, list: [] };
  const [totals, list] = await Promise.all([totalsOf(locals.session.accountId), studiesFor(locals.session.accountId).catch(() => null)]); return { ...base, signedIn: true, totals, list };
};
const Totals = z.object({ say: z.enum(['on', 'off']), version: z.string().regex(/^[0-9a-f]{16}$/) });
export const actions: Actions = {
  /** The same record as the switch in the privacy centre. His "off" is never refused. */
  totals: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, '/signin?next=%2Fprivacy%2Fresearch');
    const me = locals.session.accountId, p = Totals.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: 'Nothing was changed. Open this page again and press it once more.' }); const on = p.data.say === 'on';
    if (on && (await limited(`research-on:${me}`, 20, 60 * 60 * 1000))) return fail(429, { message: 'That was a lot at once. It is still off. Try again in an hour.' });
    try { await recordConsent(me, 'research', on, { wordingVersion: p.data.version }); } catch { return fail(503, { message: 'MCSA could not save that. Nothing was changed. Press it again in a moment.' }); }
    throw redirect(303, `/privacy/research?did=${p.data.say}`);
  }
};
