import { error } from '@sveltejs/kit';
import * as env from '$app/env/private'; // L720: Kit 3 (declared in src/env.ts)
import { showcaseOn } from '$lib/server/showcase';
import cfg from '../../../config/showcase.v0.json';

// L422: demo builds only (src/lib/server/showcase.ts); otherwise a plain 404, as for an address that does not exist.
export const load = () => {
  if (!showcaseOn(env)) error(404, 'Not found');
  return { groups: cfg.groups, statusWords: cfg.statusWords };
};
