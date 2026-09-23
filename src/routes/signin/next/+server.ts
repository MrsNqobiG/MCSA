import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isPendingExpert } from '$lib/server/authz';

/** After sign-in (or a second factor): where this account belongs. One place for the rule. */
export const GET: RequestHandler = ({ locals }) => {
  const s = locals.session;
  if (!s) throw redirect(303, '/signin');
  if (s.role === 'expert') throw redirect(303, isPendingExpert(s) ? '/?screen=pro3' : '/expert');
  if (s.role === 'moderator' || s.role === 'admin') throw redirect(303, '/moderate');
  throw redirect(303, '/?screen=home');
};
