import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireStaff } from '$lib/server/authz';
import { secondsLeft } from '$lib/server/staff-idle';

/** X-12 (L1156): GET asks how long is left and changes nothing; POST says somebody is here (hooks.server.ts writes it down). */
const FRESH = { headers: { 'cache-control': 'no-store' } };
const who = (locals: App.Locals) => { requireStaff(locals, ['expert', 'moderator', 'admin']); return locals.idle!; };
export const GET: RequestHandler = ({ locals }) => json({ left: secondsLeft(who(locals)) }, FRESH);
export const POST: RequestHandler = ({ locals }) => json({ left: who(locals).limit }, FRESH);
