import { error } from '@sveltejs/kit';
import { postById } from '$lib/posts-rally-wins.js';

export const load = ({ params }: { params: { id: string } }) => {
  const post = postById(params.id);
  if (!post) error(404, 'Post not found');
  return { post };
};
