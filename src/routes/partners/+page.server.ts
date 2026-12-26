import type { PageServerLoad } from './$types';
import { partnersWithLessons } from '$lib/server/pro-lessons';
import { listed } from '$lib/server/partners';

/** N121: the partners an admin checked (F268), and those with no listing whose lesson is up (F253). The rest of the page is still made-up partners, and says so. */
export const load: PageServerLoad = async () => { try { const [partners, real] = await Promise.all([listed(), partnersWithLessons()]); return { down: false, partners, real }; } catch { return { down: true, partners: [], real: [] }; } };
