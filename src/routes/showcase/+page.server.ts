import { error } from '@sveltejs/kit';
import * as privateEnv from '$app/env/private'; // L916: Kit 3 (its old dynamic-private env module is deprecated and untyped)
import { showcaseOn } from '$lib/server/showcase';
import cfg from '../../../config/showcase.v0.json';

// L422: demo builds only (src/lib/server/showcase.ts); otherwise a plain 404, as for an address that does not exist.
export const load = () => {
  if (!showcaseOn({ ...privateEnv })) error(404, 'Not found');
  return { groups: cfg.groups, statusWords: cfg.statusWords };
};
