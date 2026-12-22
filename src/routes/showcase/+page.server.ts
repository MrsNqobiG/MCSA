import { error } from '@sveltejs/kit';
import { env } from '$lib/server/private-env.js'; // L722: Kit 3
import { showcaseOn } from '$lib/server/showcase';
import cfg from '../../../config/showcase.v0.json';

// L422: demo builds only (src/lib/server/showcase.ts); otherwise a plain 404, as for an address that does not exist.
export const load = () => {
  if (!showcaseOn(env)) error(404, 'Not found');
  return { groups: cfg.groups, statusWords: cfg.statusWords };
};
