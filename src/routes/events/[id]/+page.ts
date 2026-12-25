import { error } from '@sveltejs/kit';
import { BETTER_MAN_MORE } from '$lib/better-man-more.js';

export const load = ({ params }: { params: { id: string } }) => {
  const event = BETTER_MAN_MORE.events.find((e) => e.id === params.id);
  if (!event) error(404, 'Event not found');
  return { event };
};
