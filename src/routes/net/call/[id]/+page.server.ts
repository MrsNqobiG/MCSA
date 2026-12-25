import { error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import cfg from '../../../../../config/net.v0.json';
import { incoming, stepBack } from '$lib/server/net';

export const csr = false;

/** N18: one call, for a man who is still in that Net. Anyone else gets the same "not here". */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' });
  const c = locals.session && (await incoming(locals.session.accountId, params.id));
  if (!c) throw error(404, 'That is not here any more.');
  return { ...c, respond: cfg.respond };
};
export const actions: Actions = {
  back: async ({ locals, params }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    await stepBack(locals.session.accountId, params.id);
    return { back: true };
  }
};
