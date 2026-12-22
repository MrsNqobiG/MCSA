import { error } from '@sveltejs/kit';
import { DEMO_CREWS } from '$lib/crews-community.js';

/** The crew pages with no real data yet (huddle, awards, merge) open only for a labelled demo crew. */
export const load = ({ params }: { params: { id: string } }) => {
  const crew = DEMO_CREWS.find((c) => c.id === params.id);
  if (!crew) error(404, 'Crew not found');
  return { crew };
};
