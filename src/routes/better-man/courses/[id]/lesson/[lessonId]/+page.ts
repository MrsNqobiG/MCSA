import { error } from '@sveltejs/kit';
import { courseById, lessonOf } from '$lib/better-man-core.js';

export const load = ({ params }: { params: { id: string; lessonId: string } }) => {
  const course = courseById(params.id);
  const lesson = course ? lessonOf(course, params.lessonId) : null;
  if (!course || !lesson) error(404, 'Lesson not found');
  return { course, lesson };
};
