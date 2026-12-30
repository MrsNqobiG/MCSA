import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { PARTNERS_CONFIG, partnerById } from '$lib/partners.js';

type Partner = NonNullable<ReturnType<typeof partnerById>>;
export interface Shown { real: boolean; state: 'here' | 'gone' | 'down'; partner: Partner | null; lessons: { id: string; title: string }[]; next: number | null; talks: { id: string; title: string; from: string; where: string | null }[] }
/** A made-up partner is in the app itself. A real one is asked for each time (F268), so one that was taken off is never still shown. */
export const load: PageLoad = async ({ params, url, fetch }): Promise<Shown> => {
  const demo = partnerById(params.id); if (demo) return { real: false, state: 'here', partner: demo, lessons: [], next: null, talks: [] };
  const none = { real: true, partner: null, lessons: [], next: null, talks: [] }; let r: Response, j;
  try { r = await fetch(`/api/partners/${encodeURIComponent(params.id)}?pages=${encodeURIComponent(url.searchParams.get('pages') ?? '1')}`, { signal: AbortSignal.timeout(10_000) }); j = await r.json(); } catch { return { ...none, state: 'down' }; }
  if (r.ok && j.partner) return { real: true, state: 'here', partner: { ...j.partner, notHealthProfessionalLabel: PARTNERS_CONFIG.notHealthProfessionalLabel }, lessons: j.lessons, next: j.next, talks: j.talks };
  if (r.status !== 404) return { ...none, state: 'down' }; if (!j.gone) error(404, "That partner isn't listed."); return { ...none, state: 'gone' };
};
