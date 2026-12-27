import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { z } from 'zod';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { EXPERT_LANGUAGES, MOST_TOPICS, OWN_WORDS, TOPICS, ownProfile, saveOwnProfile } from '$lib/server/experts';
import { myName } from '$lib/server/pro-name';
import { limited } from '$lib/server/ratelimit';

// plain page: the app's own code is not loaded here
export const csr = false;

/** N49 (F167). His own only, and only what he may change without a new check. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const base = { all: EXPERT_LANGUAGES, most: OWN_WORDS, topics: TOPICS, mostTopics: MOST_TOPICS };
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals);
  try { return { ...base, down: false, handle: me.handle, now: await ownProfile(me.accountId), name: await myName(me.accountId) }; } catch { return { ...base, down: true, handle: me.handle, now: null, name: null }; }
};
const text = z.string().max(5000).catch(''), picks = z.array(z.string().max(20)).max(20).catch([]); // the real limits are in saveOwnProfile, so his words come back to him
const Form = z.object({ bio: text, how: text, languages: picks, modes: picks, topics: picks });
const WHY = {
  leads_out: 'Leave out phone numbers, links, email addresses and other apps. Men reach you here. Nothing was saved.',
  too_long: `Each part can be at most ${OWN_WORDS} letters. Nothing was saved.`,
  topics: `Tick at most ${MOST_TOPICS} things you can help with. Nothing was saved.`,
  pick_one: 'Pick at least one language and one way to talk. Nothing was saved.',
  not_verified: 'You can change this once a person has checked you. Nothing was saved.'
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = expert(locals), f = await request.formData();
    const p = Form.parse({ bio: f.get('bio'), how: f.get('how'), languages: f.getAll('lang'), modes: f.getAll('mode'), topics: f.getAll('topic') });
    if (await limited(`expert-words:${me.accountId}`, 30, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved. Try again in an hour.', kept: p });
    try {
      const r = await saveOwnProfile(me.accountId, p);
      return r.ok ? { saved: true, message: 'Saved. Men can see it within a minute.' } : fail(400, { message: WHY[r.reason], kept: p });
    } catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.', kept: p }); }
  }
};
