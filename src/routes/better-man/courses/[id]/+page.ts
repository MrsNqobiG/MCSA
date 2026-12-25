import { error } from '@sveltejs/kit';
import { courseById } from '$lib/better-man-core.js';

export const load = ({ params }: { params: { id: string } }) => {
  const course = courseById(params.id);
  if (!course) error(404, 'Course not found');
  return { course };
};
