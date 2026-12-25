import { error, redirect } from '@sveltejs/kit';
import { toolById } from '$lib/better-man-tools.js';

export const load = ({ params, url }: { params: { id: string }; url: URL }) => {
  const tool = toolById(params.id);
  if (!tool) error(404, 'Tool not found');
  if (tool.player) redirect(307, tool.player + (url.searchParams.get('from') === 'heavy' ? '?from=heavy' : '')); // nothing is kept after the heavy-day card; the breathing tools use the existing calm shell (/tools/…)
  return { tool };
};
