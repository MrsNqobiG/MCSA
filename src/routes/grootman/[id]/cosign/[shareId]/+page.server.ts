import { error, redirect, fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { answerShare, menteeShares, type ShareAnswer } from '$lib/server/grootman';
import { manView } from '$lib/server/grootman-man';
import { pausedNow } from '$lib/server/grootman-pause';
import { limited } from '$lib/server/ratelimit';

/**
 * N117 (with GM-20, GM-21, GM-22) · one goal a man shared, seen by the grootman who walks beside him. The mentorship must be
 * HIS, or it is a 404. He sees only what the man chose to share, and can co-sign, suggest one line, or step aside. He can
 * never change or stop the goal.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(`/grootman/${params.id}/cosign/${params.shareId}`)}`);
  setHeaders({ 'cache-control': 'no-store' });
  if (await pausedNow(locals.session.accountId)) throw redirect(303, '/grootman'); // GM-33 (F160): that page says why nothing here opens
  if (!UUID.test(params.id) || !UUID.test(params.shareId)) throw error(404, 'Not one of your men');
  const m = await menteeShares(locals.session.accountId, params.id);
  if (!m) throw error(404, 'Not one of your men');
  const s = m.shares.find((x) => x.shareId === params.shareId);
  if (!s) throw error(404, 'He no longer shares that goal.');
  const answer = s.cosignedAt ? 'cosigned' : s.declinedAt ? 'declined' : s.tweak ? 'tweak' : null;
  return { handle: m.handle, share: { title: s.title, step: s.step, days: s.daysShowedUp, tweak: s.tweak, answer, news: s.news } as const, canWrite: !!(await manView(locals.session.accountId, params.id))?.canWrite };
};

const Tweak = z.object({ line: z.string().trim().min(1).max(300) });
async function answer(locals: App.Locals, shareId: string, a: ShareAnswer, said: string) {
  const line = a.as === 'tweak' ? a.line : ''; // given back with every "no", so his words are never lost
  if (!locals.session) throw redirect(303, '/signin');
  if (!UUID.test(shareId)) return fail(404, { bad: true, line, message: 'He no longer shares that goal.' });
  if (await limited(`cosign:${locals.session.accountId}`, 30, 10 * 60 * 1000)) return fail(429, { bad: true, line, message: 'That was a lot at once. Try again in a few minutes.' });
  try {
    const r = await answerShare(locals.session.accountId, shareId, a);
    if (r.ok) return { bad: false, line: '', message: said };
    return fail(r.reason === 'not_found' ? 404 : 409, { bad: true, line, message: r.reason === 'not_found' ? 'He no longer shares that goal.' : 'You have already answered this one.' });
  } catch { return fail(503, { bad: true, line, message: 'MCSA could not save that. Try again.' }); }
}

export const actions: Actions = {
  cosign: ({ locals, params }) => answer(locals, params.shareId, { as: 'cosigned' }, 'Co-signed. He will see it.'),
  pass: ({ locals, params }) => answer(locals, params.shareId, { as: 'declined' }, "No problem. He will see that you can't co-sign this one."),
  tweak: async ({ locals, params, request }) => {
    const t = Tweak.safeParse(Object.fromEntries(await request.formData()));
    if (!t.success) return fail(400, { bad: true, line: '', message: 'Write one line, up to 300 characters.' });
    return answer(locals, params.shareId, { as: 'tweak', line: t.data.line }, 'Sent. He decides whether to use it.');
  }
};
