import { json } from '@sveltejs/kit';
import { isLeaving } from './post-access';

/** L834: the answer to anything he would put before other men while his deletion is planned, or null. Taking something back,
 *  leaving a crew, blocking, reporting, asking for help, his check-in and reading never ask this. */
export const leavingNo = async (accountId: string): Promise<Response | null> =>
  (await isLeaving(accountId)) ? json({ ok: false, reason: 'leaving', helpUrl: '/help' }, { status: 409 }) : null;
