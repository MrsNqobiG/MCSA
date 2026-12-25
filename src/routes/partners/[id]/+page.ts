import { error } from '@sveltejs/kit';
import { partnerById } from '$lib/partners.js';

export const load = ({ params }: { params: { id: string } }) => {
  const partner = partnerById(params.id);
  if (!partner) error(404, 'Community partner not found');
  return { partner };
};
