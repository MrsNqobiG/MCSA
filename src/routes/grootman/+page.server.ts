import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { crewsIGuide } from '$lib/server/crew-backup';
import { breakNow } from '$lib/server/grootman-break';
import { myOffers } from '$lib/server/grootman-match';
import { steppingBack, wasGrootman } from '$lib/server/grootman-step-back';
import { pausedNow } from '$lib/server/grootman-pause';
import { warnedOnce } from '$lib/server/grootman-warn';
import { weeklyFor } from '$lib/server/weekly-ask';
import { menNow } from '$lib/server/grootman-man';
import { plansOf } from '$lib/server/grootman-check-in';
import { isGrootman, RULES, rulesRead } from '$lib/server/grootman-rules';
import { toConfirm } from '$lib/server/grootman-task';
import { myMen } from '$lib/server/grootman';
import { placesOf } from '$lib/server/grootman-places';
import grootman from '../../../config/grootman.v0.json';

/**
 * L433 — Grootman home. A grootman is a man who mentors others; he is authorised by a mentorship row, never by a role.
 * If he mentors no one, he is not set up as a grootman (the roster is an operations task). He sees his men by handle,
 * and how many of their shared goals still need co-signing — never a journal, a check-in, or anything else.
 */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin');
  setHeaders({ 'cache-control': 'no-store' });
  const me = locals.session.accountId, [men, away, offers, back, walked, plans, his, read, now, paused, finished, most, weekly, warned] = await Promise.all([myMen(me), breakNow(me), myOffers(me), steppingBack(me), wasGrootman(me), plansOf(me), isGrootman(me), rulesRead(me), menNow(me), pausedNow(me), toConfirm(me), placesOf(me), weeklyFor(me), warnedOnce(me)]);
  if (paused && men.length) return { warned, paused: true as const, huddle: null, his, back, rules: 'read' as const, men: [], finished: 0, away, walked, offers: 0, unanswered: 0, most, onCall: grootman.onCallCard }; // GM-33: none of it leaves the server
  // the next huddle he stands by for; if the crews can't be read, his men still show
  const huddle = his ? (await crewsIGuide(me).catch(() => [])).filter((c) => c.backup === 'me' && c.next && c.next.state !== 'ended').map((c) => ({ crew: c.id, name: c.sensitive ? 'your crew' : c.name, live: c.next!.state === 'live', at: c.next!.startsAt })).sort((a, b) => a.at.localeCompare(b.at))[0] ?? null : null;
  return { warned, paused: false as const, huddle, finished: finished.length, his, rules: !read ? 'new' as const : read.version === RULES.version ? 'read' as const : 'changed' as const, men: men.map((m) => ({ ...m, plan: plans[m.mentorshipId] ?? null, wroteAt: now[m.mentorshipId]?.wroteAt ?? null, tasks: now[m.mentorshipId]?.tasks ?? 0, weekly: !!weekly[m.mentorshipId] }))
    .sort((a, b) => (a.plan?.at ?? '9').localeCompare(b.plan?.at ?? '9')), // the next talk first, then by name; never by how active a man is
    away, back, walked, offers: offers.length, unanswered: offers.filter((o) => !o.said).length, most, start: grootman.startsWithAtMost, onCall: grootman.onCallCard };
};
