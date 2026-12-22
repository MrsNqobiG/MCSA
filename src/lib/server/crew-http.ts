import { json } from '@sveltejs/kit';

/** F7: crews are for members, signed in. Every refusal carries the help link. */
const STATUS: Record<string, number> = { signed_out: 401, members_only: 403, not_found: 404, not_open: 404, not_yours: 403, rate_limited: 429, bad_request: 400, bad_name: 400 };
export const crewNo = (reason: string) => json({ ok: false, reason, helpUrl: '/help' }, { status: STATUS[reason] ?? 409 });
export const crewMan = (locals: App.Locals): { id: string } | Response =>
  !locals.session ? crewNo('signed_out') : locals.session.role !== 'member' ? crewNo('members_only') : { id: locals.session.accountId };
