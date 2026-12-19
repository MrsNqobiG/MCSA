import { error, redirect } from '@sveltejs/kit';
import { toolById } from '$lib/better-man-tools.js';

export const load = ({ params }: { params: { id: string } }) => {
  const tool = toolById(params.id);
  if (!tool) error(404, 'Tool not found');
  if (tool.player) redirect(307, tool.player); // the breathing tools use the existing calm shell (/tools/…)
  return { tool };
};
