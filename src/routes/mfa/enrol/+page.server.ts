import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { isStaff } from '$lib/server/authz';
import { beginEnrolment, confirmEnrolment, hasMfa, mfaRequiredFor, openPending, sealPending } from '$lib/server/mfa';
import { setSessionCookie } from '$lib/server/http';
import { canSeal } from '$lib/server/crypto';
import { limited } from '$lib/server/ratelimit';

/**
 * MFA enrolment for privileged roles (M3.4). Reached by a signed-in verified expert, moderator or
 * admin who has no second factor yet — authz.ts sends them here from every staff surface. The
 * secret lives only in an encrypted ten-minute cookie until the first code proves the app holds it;
 * then it is stored encrypted, every session is rotated, and the staff page opens.
 * The key is shown as TEXT to copy into the app (no QR library; H5: codes are never dictated).
 */
type Enrol = { accountId: string; secret: string; exp: number };
const STAFF = ['expert', 'moderator', 'admin'] as const;

export const load: PageServerLoad = async ({ locals, cookies }) => {
  if (!locals.session) throw redirect(303, '/signin');
  if (!isStaff(locals.session, STAFF) || !mfaRequiredFor(locals.session)) throw error(403, 'privileged role required');
  if (await hasMfa(locals.session.accountId)) return { enrolled: true, noKey: false, uri: '', secret: '' }; // a code or a passkey (L74)
  if (!canSeal()) return { enrolled: false, noKey: true, uri: '', secret: '' }; // L942: the app's secret can't be kept here; a passkey can be set up without one, but no second factor signs in without one, so the page tells him to stay signed in
  const existing = openPending<Enrol>('enrolment', cookies.get('mcsa_mfa_enrol'));
  const secret = existing && existing.accountId === locals.session.accountId ? existing.secret : beginEnrolment(locals.session.handle).secret;
  if (!existing || existing.accountId !== locals.session.accountId) {
    cookies.set('mcsa_mfa_enrol', sealPending('enrolment', { accountId: locals.session.accountId, secret }), { path: '/mfa', httpOnly: true, secure: true, sameSite: 'lax', maxAge: 600 });
  }
  const { uri } = { uri: beginEnrolment(locals.session.handle).uri.replace(/secret=[^&]+/, `secret=${secret}`) };
  return { enrolled: false, noKey: false, uri, secret: secret.replace(/(.{4})/g, '$1 ').trim() };
};

export const actions: Actions = {
  default: async ({ locals, cookies, request }) => {
    if (!locals.session) throw redirect(303, '/signin');
    if (!isStaff(locals.session, STAFF) || !mfaRequiredFor(locals.session)) throw error(403, 'privileged role required');
    if (!canSeal()) return fail(503, { message: '' }); // the page says it
    const p = openPending<Enrol>('enrolment', cookies.get('mcsa_mfa_enrol'));
    if (!p || p.accountId !== locals.session.accountId) return fail(400, { message: 'This set-up expired. Reload the page for a fresh key.' });
    if (await limited(`mfa-enrol:${locals.session.accountId}`, 8, 10 * 60 * 1000)) return fail(429, { message: 'Too many tries. Wait ten minutes.' });
    const form = await request.formData();
    const code = String(form.get('code') ?? '').trim().slice(0, 12);
    if (!/^\d{6}$/.test(code.replace(/\s+/g, ''))) return fail(400, { message: 'Enter the 6-digit code your app shows for MCSA.' });
    const res = await confirmEnrolment(locals.session.accountId, p.secret, code);
    if (!res.ok) return fail(400, { message: 'That code did not match. Check the key was copied exactly, wait for the next code, and try again.' });
    cookies.delete('mcsa_mfa_enrol', { path: '/mfa' });
    setSessionCookie(cookies, res.sessionId, locals.session.handle);
    throw redirect(303, '/signin/next');
  }
};
