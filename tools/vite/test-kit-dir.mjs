/**
 * test-kit-dir — L752. SvelteKit writes the environment, the database addresses included, into its generated folder when
 * a run starts, and the tests read it from there. With one folder for all, a second test run on another database moved
 * the first run onto it halfway through, and tests failed for no fault of their own. So each set of databases gets a
 * folder of its own. Anything but a test run (dev, build, type check) keeps SvelteKit's usual .svelte-kit.
 */
import { createHash } from 'node:crypto';

/** @param {Record<string, string | undefined>} env */
export function testKitDir(env) {
  if (!env.VITEST) return '.svelte-kit';
  const urls = Object.keys(env).filter((k) => k.startsWith('PG_URL_')).sort().map((k) => `${k}=${env[k]}`).join('\n');
  return `.svelte-kit/tests-${createHash('sha256').update(urls).digest('hex').slice(0, 12)}`; // a hash: the addresses hold passwords
}
