import type { PageServerLoad } from './$types';
import { env } from '$lib/server/private-env.js';
import { showcaseOn } from '$lib/server/showcase';

/**
 * Batch 12 part 2 · BM-31 Task offer. No server sends task offers yet (pros and grootmen setting tasks is not built), so a
 * real build shows the honest empty state. A demo build (SHOWCASE=on + CLINICAL_RULES_MODE=demo, server-side) shows one
 * synthetic offer behind the demo banner, so the accept / decline mechanics can be seen.
 */
export const load: PageServerLoad = () => ({ demo: showcaseOn(env) });
