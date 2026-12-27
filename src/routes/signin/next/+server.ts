import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isPendingExpert } from '$lib/server/authz';
import { nameOnPhone } from '$lib/server/named';
import { deletesOn } from '$lib/server/rights';
import { validateReturnTarget } from '$lib/onboarding.js';
import { log } from '$lib/server/log';

/** After sign-in (or a second factor): where this account belongs. One place for the rule. */
export const GET: RequestHandler = async ({ locals, cookies, url }) => {
  const s = locals.session;
  if (!s) throw redirect(303, '/signin');
  nameOnPhone(cookies, s.handle);
  // F34: an account set to be deleted says so first, whatever his role; staff never see the bar in the app. A fault here never blocks him.
  if (await deletesOn(s.accountId).catch(() => { log.error('leaving_check_failed', {}); return null; })) throw redirect(303, '/settings/keep-account');
  if (s.role === 'expert') throw redirect(303, isPendingExpert(s) ? '/?screen=pro3' : '/expert');
  if (s.role === 'admin') throw redirect(303, '/admin'); // J1: the admin desk links on to the queues and the checks
  if (s.role === 'moderator') throw redirect(303, '/moderate');
  // N6: back to the page he was on; only a page of our own, and never one of the pages that sign him in or out
  const to = validateReturnTarget(url.searchParams.get('to'), '/?screen=home');
  throw redirect(303, /^\/(api|signin|session-expired|recover|mfa|lock|goodbye)(\/|\?|$)/i.test(to) ? '/?screen=home' : to);
};
