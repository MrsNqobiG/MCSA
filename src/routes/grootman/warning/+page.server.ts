import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { LOOK_MOST } from '$lib/server/grootman-look';
import { askAboutWarning, myWarnings } from '$lib/server/grootman-warn';
import { limited } from '$lib/server/ratelimit';

/** GM-33, GM-44 (F438): the warnings a person gave him as a grootman, and one second look for each. His own only. */
const FROM = '/signin?next=/grootman/warning';
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, FROM);
  setHeaders({ 'cache-control': 'no-store' });
  const warnings = await myWarnings(locals.session.accountId);
  if (!warnings.length) throw redirect(303, '/grootman');
  return { warnings, most: LOOK_MOST };
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, FROM);
    const form = await request.formData(), id = z.uuid().safeParse(form.get('warning')), words = String(form.get('words') ?? '').trim();
    if (!id.success) return fail(400, { id: '', kept: words, message: 'That did not work. Nothing was sent.' });
    const back = { id: id.data, kept: words };
    if (!words || words.length > LOOK_MOST) return fail(400, { ...back, message: words ? `Keep it under ${LOOK_MOST} letters. Nothing was sent.` : 'Write what we should know first. Nothing was sent.' });
    if (await limited(`groot-warn-look:${locals.session.accountId}`, 10, 60 * 60 * 1000)) return fail(429, { ...back, message: 'That was a lot at once. Nothing was sent. Try again in an hour.' });
    try { await askAboutWarning(locals.session.accountId, id.data, words); } catch { return fail(503, { ...back, message: 'MCSA could not send that. Your words are still here. Try again.' }); }
    throw redirect(303, '/grootman/warning'); // pressed twice, or answered meanwhile: the page says where it stands
  }
};
