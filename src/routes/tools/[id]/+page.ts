import { error } from '@sveltejs/kit';
import { toolById } from '$lib/breathing.js';

export const load = ({ params }: { params: { id: string } }) => {
  const tool = toolById(params.id);
  if (!tool) error(404, 'No such tool');
  return { tool };
};
