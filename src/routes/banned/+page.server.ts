import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { LOOK_MOST, askBanLook, myBans } from '$lib/server/bans';
import { limited } from '$lib/server/ratelimit';

// plain page: the app's own code is not loaded here, so it opens on any phone
export const csr = false;

/** F200: what a banned man reads. His own only; who asked and who agreed are never sent. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const base = { most: LOOK_MOST, sent: url.searchParams.has('sent') };
  if (!locals.session) return { ...base, state: 'signed_out' as const, ban: null };
  try { const ban = (await myBans(locals.session.accountId))[0] ?? null; return { ...base, state: 'ok' as const, ban }; } catch { return { ...base, state: 'down' as const, ban: null }; }
};
const Look = z.object({ words: z.string().trim().min(1).max(LOOK_MOST) });
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, '/signin');
    const words = String((await request.formData()).get('words') ?? '').replace(/\r\n/g, '\n').slice(0, LOOK_MOST + 50), p = Look.safeParse({ words });
    if (!p.success) return fail(400, { words, message: `Write something first, up to ${LOOK_MOST} letters. Nothing was sent.` });
    try {
      if (await limited(`ban-look:${locals.session.accountId}`, 10, 10 * 60 * 1000)) return fail(429, { words, message: 'Too many tries. Wait ten minutes. Nothing was sent.' });
      if (!(await askBanLook(locals.session.accountId, p.data.words)).ok) return fail(409, { words, message: 'You asked already, or the ban is over. Nothing was sent.' });
    } catch { return fail(503, { words, message: 'MCSA could not save that. Your words are still in the box. Try again in a moment.' }); }
    throw redirect(303, '/banned?sent');
  }
};
