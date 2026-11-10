import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import cfg from '../../../config/showcase.v0.json';

/**
 * L422 (SHOWCASE_PROMPT 10 Nov): the showcase hub exists only in a demo build. Two switches, both server-side: SHOWCASE=on
 * AND the demo's own CLINICAL_RULES_MODE=demo (the setting the demo tools already require). Anything else: a plain 404,
 * the same answer as an address that does not exist. tests/unit/showcase.test.ts proves it absent from a normal build.
 */
export function showcaseOn(e: Record<string, string | undefined>): boolean {
  return e.SHOWCASE === 'on' && e.CLINICAL_RULES_MODE === 'demo';
}

export const load = () => {
  if (!showcaseOn(env)) error(404, 'Not found');
  return { groups: cfg.groups, statusWords: cfg.statusWords };
};
