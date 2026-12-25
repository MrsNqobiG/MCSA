import { error } from '@sveltejs/kit';
import { challengeById } from '$lib/better-man-tools.js';

export const load = ({ params }: { params: { id: string } }) => {
  const challenge = challengeById(params.id);
  if (!challenge) error(404, 'Challenge not found');
  return { challenge };
};
