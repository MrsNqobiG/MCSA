import { createHash } from 'node:crypto';
import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isPendingExpert } from '$lib/server/authz';
import { deletesOn } from '$lib/server/rights';
import { log } from '$lib/server/log';
import { decide } from '$lib/server/load-shed.js';
import { loadStatus } from '$lib/server/metrics';
import shedCfg from '../../../../config/load-shed.v0.json';

/** L832 (operator, 21 Dec: "Send to review queue"): this server would turn that page away right now */
const turnedAway = (path: string) => decide(path, 'GET', loadStatus().eventLoopLagMs, shedCfg) !== null;

/** After sign-in (or a second factor): where this account belongs. One place for the rule. */
export const GET: RequestHandler = async ({ locals, cookies }) => {
  const s = locals.session;
  if (!s) throw redirect(303, '/signin');
  // F37: whose journal and goals this phone may show from now on (private-store.js reads it, and takes it out). A short hash, not his handle
  cookies.set('mcsa_named', createHash('sha256').update('mcsa-whose|' + s.handle.toLowerCase()).digest('hex').slice(0, 16), { path: '/', httpOnly: false, secure: true, sameSite: 'strict', maxAge: 60 * 60 * 24 * 30 });
  // F34: an account set to be deleted says so first, whatever his role; staff never see the bar in the app. A fault here never blocks him.
  if (await deletesOn(s.accountId).catch(() => { log.error('leaving_check_failed', {}); return null; })) throw redirect(303, '/settings/keep-account');
  if (s.role === 'expert') throw redirect(303, isPendingExpert(s) ? '/?screen=pro3' : '/expert');
  if (s.role === 'admin') throw redirect(303, turnedAway('/admin') ? '/review' : '/admin'); // J1: the admin desk links on to the queues and the checks
  if (s.role === 'moderator') throw redirect(303, turnedAway('/moderate') ? '/review' : '/moderate');
  throw redirect(303, '/?screen=home');
};
