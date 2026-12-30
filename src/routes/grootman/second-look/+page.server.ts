import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { askLook, LOOK_MOST, myLook } from '$lib/server/grootman-look';
import { pausedNow } from '$lib/server/grootman-pause';
import { limited } from '$lib/server/ratelimit';

/** GM-33 (F434): a second look at a grootman role that a person ended. His own only. */
const FROM = '/signin?next=/grootman/second-look';
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, FROM);
  setHeaders({ 'cache-control': 'no-store' });
  const mine = await myLook(locals.session.accountId);
  if (!mine.ended && !mine.look) throw redirect(303, '/grootman'); // nothing of his was ended
  // given back while something reported is still open: his role is paused until that is decided, and the page must not promise more
  const still = mine.look?.answer?.outcome === 'changes' && (await pausedNow(locals.session.accountId));
  return { ...mine, still, most: LOOK_MOST };
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, FROM);
    const words = String((await request.formData()).get('words') ?? '').trim();
    if (!words || words.length > LOOK_MOST) return fail(400, { kept: words, message: words ? `Keep it under ${LOOK_MOST} letters. Nothing was sent.` : 'Write what we should know first. Nothing was sent.' });
    if (await limited(`groot-look:${locals.session.accountId}`, 10, 60 * 60 * 1000)) return fail(429, { kept: words, message: 'That was a lot at once. Nothing was sent. Try again in an hour.' });
    try { await askLook(locals.session.accountId, words); } catch { return fail(503, { kept: words, message: 'MCSA could not send that. Your words are still here. Try again.' }); }
    throw redirect(303, '/grootman/second-look'); // pressed twice, or answered meanwhile: the page says where it stands
  }
};
