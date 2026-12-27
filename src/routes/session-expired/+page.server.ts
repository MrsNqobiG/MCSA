import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { validateReturnTarget } from '$lib/onboarding.js';

/** N6: why he is signed out, from what this phone still sends and never from the address. The sign-in cookie runs out by itself after
 *  12 hours; one that is still sent, while the server has no such sign-in, was ended elsewhere. Unsure: he is told the first. */
export const load: PageServerLoad = ({ locals, cookies, url }) => {
  if (locals.session) throw redirect(303, validateReturnTarget(url.searchParams.get('next'), '/?screen=home')); // signed in again in another tab
  return { reason: cookies.get('mcsa_session') && !locals.sessionUnknown ? 'elsewhere' as const : 'expired' as const };
};
