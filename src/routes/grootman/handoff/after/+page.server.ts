import { randomUUID } from 'node:crypto';
import { error, fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import cfg from '../../../../../config/grootman-handoff.v0.json';
import { askToTalk, supportLines } from '$lib/server/grootman-handoff';

export const csr = false;

/** GM-26. An offer and nothing more: "Not now" is a link, and nothing is noted. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' });
  return { signedIn: Boolean(locals.session), words: cfg.ask, lines: supportLines, ref: randomUUID() };
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    const ref = z.uuid().safeParse((await request.formData()).get('ref'));
    if (!ref.success) return fail(400, { message: 'Not sent. Try again.' });
    const r = await askToTalk(locals.session.accountId, ref.data);
    return r.ok ? { sent: true } : fail(429, { message: 'Not sent. You already have notes waiting for an answer.' });
  }
};
