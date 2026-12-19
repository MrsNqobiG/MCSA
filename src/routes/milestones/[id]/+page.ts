import { error } from '@sveltejs/kit';
import { milestoneById } from '$lib/do-over-milestones.js';

export const load = ({ params }: { params: { id: string } }) => {
  const milestone = milestoneById(params.id);
  if (!milestone) error(404, 'Milestone not found');
  return { milestone };
};
