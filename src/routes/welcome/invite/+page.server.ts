import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions } from './$types';
import { storeConfigured } from '$lib/server/db';
import { limited } from '$lib/server/ratelimit';
import { INVITE_COOKIE, lookAtInvite, plainCode } from '$lib/server/invites';

const CODE = z.string().max(200).catch('');

/** ON-31: looks the code up and keeps it for joining, in a cookie no script can read. It is used up only when his account is made. */
export const actions: Actions = {
  default: async ({ request, cookies, getClientAddress, url }) => {
    const typed = CODE.parse((await request.formData()).get('code')).slice(0, 40), code = plainCode(typed);
    const no = (status: number, why: string) => fail(status, { typed, why });
    if (!code) return no(400, 'shape');
    // many men share one address on a mobile network, so this is generous; the code itself is far too long to guess
    if (!storeConfigured('operational') || await limited(`invite:${getClientAddress()}`, 240, 60 * 60 * 1000)) return no(503, 'busy');
    let is: Awaited<ReturnType<typeof lookAtInvite>>;
    try { is = await lookAtInvite(code); } catch { return no(503, 'busy'); }
    if (is !== 'good') return no(400, is);
    cookies.set(INVITE_COOKIE, code, { path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 60 * 60 });
    redirect(303, '/welcome/age');
  }
};
