import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { validateReturnTarget } from '$lib/onboarding.js';

/** N6: why he is signed out, from what this phone still sends and never from the address. The sign-in cookie runs out by itself after
 *  12 hours; one that is still sent, while the server has no such sign-in, was ended elsewhere. Unsure: he is told the first. */
export const load: PageServerLoad = ({ locals, cookies, url }) => {
  if (locals.session) throw redirect(303, validateReturnTarget(url.searchParams.get('next'), '/?screen=home')); // signed in again in another tab
  if (locals.idleEnded) return { reason: 'idle' as const }; // X-12: a staff sign-in nobody used
  if (url.searchParams.get('reason') === 'ended') return { reason: 'ended' as const }; // F154: a page that found nobody signed in; it says "if"
  return { reason: cookies.get('mcsa_session') && !locals.sessionUnknown ? 'elsewhere' as const : 'expired' as const };
};
