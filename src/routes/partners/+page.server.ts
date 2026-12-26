import type { PageServerLoad } from './$types';
import { partnersWithLessons } from '$lib/server/pro-lessons';

/** N121 (F253): the partners who really have a lesson up. The rest of the page is still made-up partners, and says so. */
export const load: PageServerLoad = async () => { try { return { down: false, real: await partnersWithLessons() }; } catch { return { down: true, real: [] }; } };
