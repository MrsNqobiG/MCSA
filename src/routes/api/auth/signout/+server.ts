import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { signOut } from '$lib/server/auth';

export const POST: RequestHandler = async ({ locals, cookies }) => {
  if (locals.session) await signOut(locals.session.id);
  cookies.delete('mcsa_session', { path: '/' }); cookies.delete('mcsa_here', { path: '/' }); // F310
  return json({ ok: true });
};
