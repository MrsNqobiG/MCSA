import type { Title } from '$lib/learn-titles';
import { nextEvents } from './events';
import { liveLessons } from './pro-lessons';
import { WHEN } from '$lib/sa-time';

const short = (s: string) => (s.length > 200 ? s.slice(0, 199) + '…' : s);
/** F254 (A16): what anybody may read, for search on the phone: live lessons, and events that are still on. The same reads as their own pages, so nothing shows here that does not show there. */
export async function learnTitles(): Promise<Title[]> {
  const [lessons, events] = await Promise.all([liveLessons(), nextEvents(null, null, null)]);
  return [
    ...lessons.map((l) => ({ kind: 'Lesson', title: l.title, sub: l.partner ? `${l.by}. Not a health professional` : l.by, about: short(l.body.join(' ')), href: `/better-man/lessons/${l.id}` })),
    ...events.filter((e) => !e.off).map((e) => ({ kind: e.kind, title: e.title, sub: `${WHEN.format(new Date(e.from))}, ${e.province ?? 'online'}`, about: short(`${e.about} ${e.host} ${e.place ?? ''}`), href: `/events/on/${e.id}` }))
  ];
}
