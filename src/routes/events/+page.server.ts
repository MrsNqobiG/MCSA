import type { PageServerLoad } from './$types';
import { anyEvents, EVENT_KINDS, EVENTS_PAGE, nextEvents, type EventKind } from '$lib/server/events';
import { PROVINCES } from '$lib/profile-settings.js';
import { storeConfigured } from '$lib/server/db';
import { cut, pagesOf } from '$lib/server/http';

/** N12 (F173): the events staff posted. Anyone may read them; samples show only when there are none. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const p = url.searchParams.get('province'), k = url.searchParams.get('type');
  const province = PROVINCES.find((x) => x === p) ?? null, kind = k && Object.hasOwn(EVENT_KINDS, k) ? (k as EventKind) : null;
  const base = { kinds: Object.entries(EVENT_KINDS), provinces: PROVINCES, province, kind };
  if (!storeConfigured('operational')) return { ...base, real: 'none' as const, events: [], next: null };
  try {
    const pages = pagesOf(url), { rows: events, next } = cut(await nextEvents(locals.session?.accountId ?? null, province, kind, EVENTS_PAGE * pages + 1), pages, EVENTS_PAGE);
    return { ...base, real: events.length || (await anyEvents()) ? 'some' as const : 'none' as const, events, next };
  } catch { return { ...base, real: 'down' as const, events: [], next: null }; }
};
