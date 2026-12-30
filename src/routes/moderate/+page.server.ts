import { z } from 'zod';
import { fail } from '@sveltejs/kit';
import { reasonFor } from '$lib/server/shift-reason';
import { requireStaff } from '$lib/server/authz';
import type { Actions, PageServerLoad } from './$types';
import { openReportsWithSubjects, decideReport, MODERATORS } from '$lib/server/reports';
import { giveBack, takenReports } from '$lib/server/moderation-holds';
import { recordStaffRead } from '$lib/server/staff-read';
import { LEFT_ALONE } from '$lib/server/leave-distress';
import { withReviewQueue } from '$lib/server/heavy-words';
import { coverFromReport, NOT_COVERED } from '$lib/server/cover';
import { openSecondLooks, decideSecondLook } from '$lib/server/notices';
import { openRallyRequests, decideRally, wordsInReview, reviewWord } from '$lib/server/rally';
import { auditEvent } from '$lib/server/audit';
import { aiAssistOn, latestSuggestions, recordDecision, requestSuggestion } from '$lib/server/ai/moderation-assist';
import { crewRequests, crewsWithoutHolder, crewsWithRoom, decideCrew, moveRequests, offerMove, takeOver, waitingFor } from '$lib/server/crews';
import { awardNames, decideAwardName } from '$lib/server/crew-huddles';
import { openRequests, decideRequest, rulesAndPins, setRules, pin, pinUp, unpin, setRitual, weeklyBanner, runWeekly } from '$lib/server/fireside-community';
import { findBursts, heldBursts } from '$lib/server/spam-burst';
import { openAsks } from '$lib/server/edit-asks';
import { autoRules, setAutoRules, waitingCount } from '$lib/server/post-holds';
import { getPool } from '$lib/server/db';
import mod from '../../../config/moderation.v0.json';

/** L613: the rooms this moderator holds (an admin sees every held room), with their rules, pins and weekly Fireside */
async function heldRooms(me: { accountId: string; role: string }) {
  const { rows } = await getPool('operational').query(
    `SELECT id, name, held_by = $1 AS mine FROM operational.rooms WHERE tier NOT IN ('private', 'crew') AND held_by IS NOT NULL AND ($2 = 'admin' OR held_by = $1) ORDER BY name LIMIT 50`, [me.accountId, me.role]);
  return Promise.all(rows.map(async (r) => ({ id: r.id as string, name: r.name as string, mine: r.mine as boolean, ...(await rulesAndPins(r.id)), auto: await autoRules(r.id), weekly: await weeklyBanner(r.id) })));
}
const MODS = [...MODERATORS] as ('moderator' | 'admin')[];

/**
 * The ENFORCEMENT queue (M6): reports men filed, in the operational store. Separate from the
 * distress queue (/review, clinical store) by construction — this page imports nothing clinical
 * and cannot see a distress disclosure (scripts/audit/two-queues.mjs). Server-side role check;
 * opening it is a logged, justified privileged view (NODE C1 pattern, as on /review).
 */
export const load: PageServerLoad = async ({ locals, url }) => {
  const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
  const why = await reasonFor(me.accountId, 'reports', url);
  if (!why) return { needsWhy: true, withCare: [] as string[], taken: [] as Awaited<ReturnType<typeof takenReports>>, editAsks: 0, bursts: 0, waitingPosts: 0, crews: [] as Omit<Awaited<ReturnType<typeof crewRequests>>[number], 'author'>[], moves: [] as { id: string; name: string; handle: string }[], crewsAlone: [] as { id: string; name: string }[], crewPlaces: [] as { id: string; label: string }[], names: [] as Awaited<ReturnType<typeof awardNames>>, waits: [] as Awaited<ReturnType<typeof waitingFor>>, why: '', ai: false, suggestions: {} as Awaited<ReturnType<typeof latestSuggestions>>, items: [] as Awaited<ReturnType<typeof openReportsWithSubjects>>['items'], rallies: [] as Awaited<ReturnType<typeof openRallyRequests>>, words: [] as Awaited<ReturnType<typeof wordsInReview>>, requests: [] as Omit<Awaited<ReturnType<typeof openRequests>>[number], 'author'>[], held: [] as Awaited<ReturnType<typeof heldRooms>>, looks: { items: [] as Omit<Awaited<ReturnType<typeof openSecondLooks>>['items'][number], 'author'>[], waitingForAnother: 0 } };
  await auditEvent(me.accountId, 'moderate.queue_viewed', { reason: why.slice(0, 200) });
  // M5.3: rally requests and peers' words in review sit beside the reports — a person decides each
  const [reports, rallies, words, requests, held, looks, crews, moves, crewsAlone, crewPlaces, waits, names] = await Promise.all([openReportsWithSubjects(50, me.accountId), openRallyRequests(), wordsInReview(), openRequests(me), heldRooms(me), openSecondLooks(me), crewRequests(me), moveRequests(me), crewsWithoutHolder(me), crewsWithRoom(me), waitingFor(me), awardNames(me)]);
  const items = reports.items;
  // L977: which of these the review queue has, so the page offers a cover in place of Remove. If it can't tell, the press is checked again anyway
  const reported = items.filter((i) => i.kind === 'post'), has = await withReviewQueue(reported.map((i) => i.ref).filter((x) => /^[0-9a-f-]{36}$/i.test(x))).catch(() => new Set<string>());
  const withCare = reported.filter((i) => has.has(i.ref)).map((i) => i.id);
  // L350: each man whose post, profile, report or rally words are on this screen sees the read (N33); the ids stay here
  await recordStaffRead(me, reports.subjects, 'report_review');
  await recordStaffRead(me, reports.reporters, 'report_filed');
  await recordStaffRead(me, [...rallies.map((r) => r.author), ...words.flatMap((w) => [w.author, w.postAuthor])], 'rally_review');
  await recordStaffRead(me, looks.items.map((l) => l.author), 'second_look'); // F5 (N56)
  // L622 (session C): a man whose Fireside request is on this screen sees the read too (N33)
  await recordStaffRead(me, requests.map((q) => q.author), 'fireside_request');
  await recordStaffRead(me, [...crews, ...moves].map((q) => q.author), 'crew_request'); // F7
  // L75: the AI assistant's suggestions, if any were asked for (a moderator presses the button; nothing runs by itself)
  const ai = aiAssistOn();
  const suggestions = ai ? await latestSuggestions(items.map((i) => i.id)) : {};
  return { needsWhy: false, withCare, taken: await takenReports(me.accountId), editAsks: (await openAsks()).length, bursts: (await findBursts(me)).length + (await heldBursts(me)).length, waitingPosts: await waitingCount(), crews: crews.map(({ author: _a, ...q }) => q), moves: moves.map(({ author: _a, ...q }) => q), crewsAlone, crewPlaces, waits, names, why, ai, suggestions, items, rallies: rallies.map(({ author: _a, ...r }) => ({ ...r, createdAt: new Date(r.createdAt).toISOString() })), words: words.map(({ author: _a, postAuthor: _p, ...w }) => ({ ...w, createdAt: new Date(w.createdAt).toISOString() })), requests: requests.map(({ author: _a, ...q }) => q), held, looks: { ...looks, items: looks.items.map(({ author: _a, ...l }) => l) } };
};

export const actions: Actions = {
  // L839: a report he opened goes back to the others
  giveBack: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    await giveBack(me.accountId, 'report', String((await request.formData()).get('id') ?? ''));
    return { gaveBack: true };
  },
  // F7 (N88): a new crew opens only when a moderator agrees to hold it himself
  crew: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const f = await request.formData();
    const decision = String(f.get('decision') ?? '');
    if (decision !== 'yes' && decision !== 'no') return fail(400, { message: 'Hold it or decline it.' });
    const res = await decideCrew({ accountId: me.accountId, role: me.role }, String(f.get('id') ?? ''), { yes: decision === 'yes', reason: String(f.get('reason') ?? '') });
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 400, { message: res.reason === 'reason_required' ? 'A no needs a reason he can read (up to 300 characters).' : 'That crew was already decided, or you asked for it yourself.' });
    return { crew: decision };
  },
  crewHold: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    return (await takeOver(me, String((await request.formData()).get('id') ?? ''))) ? { crew: 'held' } : fail(400, { message: 'Another moderator already holds that crew.' });
  },
  // MJ-34 (operator, 29 Oct): a person reads every award name before it is used
  awardName: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const f = await request.formData();
    const ok = f.get('decision') === 'yes';
    if (!ok && f.get('decision') !== 'no') return fail(400, { message: 'Use it or leave it out.' });
    return (await decideAwardName(me, String(f.get('name') ?? ''), ok)) ? { crew: ok ? 'name_yes' : 'name_no' } : fail(400, { message: 'That name is not on the list.' });
  },
  crewMove: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const f = await request.formData();
    return (await offerMove(me, String(f.get('id') ?? ''), String(f.get('handle') ?? ''), String(f.get('to') ?? ''))) ? { crew: 'offered' } : fail(400, { message: 'Pick another crew with a place open. He may also have changed his mind.' });
  },
  // L613 (N7): a Fireside request decided with a note; an approval names the moderator who will hold it (Δ077)
  fireside: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const f = await request.formData();
    const decision = String(f.get('decision') ?? '');
    if (decision !== 'approved' && decision !== 'declined' && decision !== 'changes') return fail(400, { message: 'Approve, ask for changes or decline. Nothing else exists here.' });
    const res = await decideRequest({ accountId: me.accountId, role: me.role }, String(f.get('id') ?? ''), { decision, note: String(f.get('note') ?? ''), moderatorHandle: String(f.get('moderator') ?? ''), description: String(f.get('description') ?? '') });
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 400, { message: res.reason === 'note_required' ? 'A decision needs a note he can read (up to 300 characters).' : res.reason === 'not_a_moderator' ? 'Name a moderator to hold it (his handle).' : res.reason === 'description_required' ? 'Write the line men will see under the room\'s name (his note stays private).' : 'That request is no longer open.' });
    return { fireside: decision };
  },
  // L613 (MJ-04, N11): rules, pins and the weekly Fireside, only for a room he holds (checked again in the module)
  rules: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const f = await request.formData();
    const res = await setRules({ accountId: me.accountId, role: me.role }, String(f.get('roomId') ?? ''), String(f.get('rules') ?? '').split('\n'));
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 400, { message: res.reason === 'forbidden' ? 'Only the moderator who holds this room can change its rules.' : 'One rule per line, up to 10 lines of 200 characters.' });
    return { rules: 'saved' };
  },
  // F196 (MD-04): what waits for a person in this room
  autoRules: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const f = await request.formData(), words = String(f.get('words') ?? '').split('\n').map((w) => w.trim()).filter(Boolean);
    const res = await setAutoRules(me, String(f.get('roomId') ?? ''), { links: f.get('links') === 'yes', words });
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 400, { message: res.reason === 'forbidden' ? 'Only the moderator who holds this room can change what waits in it.' : 'One phrase per line, 3 to 60 letters each, up to 50 lines. Nothing was saved.' });
    return { autoRules: f.get('links') === 'yes' || words.length ? 'Members see on the room page that such posts wait.' : 'Nothing waits in this room now.' };
  },
  pin: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const f = await request.formData();
    const res = await pin({ accountId: me.accountId, role: me.role }, String(f.get('roomId') ?? ''), { title: String(f.get('title') ?? ''), url: String(f.get('url') ?? '') });
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 400, { message: res.reason === 'forbidden' ? 'Only the moderator who holds this room can pin here.' : res.reason === 'too_many_pins' ? 'This room has 20 pins. Unpin one first.' : 'A pin needs a title; a link must start with https:// or http://.' });
    return { pinned: true };
  },
  // F255 (MD-04)
  pinUp: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const p = z.object({ id: z.uuid() }).safeParse(Object.fromEntries(await request.formData()));
    const res = p.success ? await pinUp({ accountId: me.accountId, role: me.role }, p.data.id) : { ok: false as const, reason: 'not_found' as const };
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 409, { message: res.reason === 'first' ? 'That pin is already at the top.' : 'That pin is gone, or not yours to move.' });
    return { pinMoved: true };
  },
  unpin: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const res = await unpin({ accountId: me.accountId, role: me.role }, String((await request.formData()).get('id') ?? ''));
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 400, { message: 'That pin is gone, or not yours to remove.' });
    return { unpinned: true };
  },
  ritual: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const f = await request.formData();
    const res = await setRitual({ accountId: me.accountId, role: me.role }, String(f.get('roomId') ?? ''), { weekday: Number(f.get('weekday')), time: String(f.get('time') ?? ''), questions: [f.get('q1'), f.get('q2'), f.get('q3')].map((x) => String(x ?? '')) });
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 400, { message: res.reason === 'forbidden' ? 'Only the moderator who holds this room can set its weekly Fireside.' : res.reason === 'ran_today' ? 'It ran today, so its day and time stay as they are until tomorrow. Nothing was changed.' : 'A day, a time (HH:MM) and three questions.' });
    return { ritual: 'saved' };
  },
  // F10 (N11): it runs only while its moderator is there
  weekly: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const f = await request.formData();
    const on = f.get('on') === 'yes';
    const res = await runWeekly({ accountId: me.accountId, role: me.role }, String(f.get('roomId') ?? ''), on);
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 400, { message: res.reason === 'forbidden' ? 'Only the moderator who holds this room can do that.' : on ? 'It opens only in the hour it is set for, once a week.' : 'It is not open.' });
    return { weekly: on ? 'open' : 'closed' };
  },
  rally: async ({ locals, request }) => {
    const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
    const form = await request.formData();
    const postId = String(form.get('postId') ?? '');
    const decision = String(form.get('decision') ?? '');
    if (decision !== 'opened' && decision !== 'declined') return fail(400, { message: 'Open words or keep it to stickers — nothing else exists here.' });
    const res = await decideRally({ accountId: me.accountId, role: me.role }, postId, decision, Number(form.get('edits') ?? 0));
    if (!res.ok) return fail(400, { message: 'Not done: it was already decided, he has not said yes, or he changed his words since you read them. Look again.' });
    return { rally: decision };
  },
  word: async ({ locals, request }) => {
    const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
    const form = await request.formData();
    const res = await reviewWord({ accountId: me.accountId, role: me.role }, String(form.get('id') ?? ''), Number(form.get('edits') ?? 0));
    if (!res.ok) return fail(400, { message: 'That word was already shown, or he changed it since you read it. Look again.' });
    return { word: 'shown' };
  },
  // L75: a moderator asks for a suggestion on one reported post. It is advice, labelled as AI; the decision stays his.
  suggest: async ({ locals, request }) => {
    const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
    const id = String((await request.formData()).get('id') ?? '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail(400, { message: 'Unknown report.' });
    const res = await requestSuggestion(id, me.accountId);
    return { suggested: res ? res.status : 'off' };
  },
  // F5 (N56): "Ask for a second look": never the moderator who made the decision (checked again in the module)
  look: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role');
    const f = await request.formData();
    const outcome = String(f.get('outcome') ?? '');
    if (outcome !== 'kept' && outcome !== 'changed') return fail(400, { message: 'Keep the decision or change it — nothing else exists here.' });
    const res = await decideSecondLook({ accountId: me.accountId, role: me.role }, String(f.get('id') ?? ''), outcome, String(f.get('reason') ?? ''), Number(f.get('rulings') ?? -1));
    if (!res.ok) return fail(res.reason === 'forbidden' || res.reason === 'own_decision' ? 403 : 400, { message: res.reason === 'own_decision' ? 'You decided on this one, or it is about you, so another moderator answers it.' : res.reason === 'new_ruling' ? 'Another moderator just removed the same thing on another report. Read it again below, then answer.' : res.reason === 'bad_request' ? 'He reads your reason, so write one (up to 300 characters).' : 'Someone already answered that one.' });
    return { look: outcome };
  },
  // L977: not a decision about the man, so nothing here takes a rule, a note or a pause
  cover: async ({ locals, request }) => {
    const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
    const res = await coverFromReport(me, String((await request.formData()).get('id') ?? ''));
    return res.ok ? { decided: 'covered' } : fail(res.reason === 'cannot_check' ? 503 : res.reason === 'forbidden' ? 403 : 409, { message: NOT_COVERED[res.reason] });
  },
  decide: async ({ locals, request }) => {
    const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
    const form = await request.formData();
    const id = String(form.get('id') ?? '');
    const decision = String(form.get('decision') ?? '');
    const note = String(form.get('note') ?? '');
    if (decision !== 'kept' && decision !== 'removed') return fail(400, { message: 'Keep or remove — nothing else exists here.' });
    const ruling = { rule: String(form.get('rule') ?? ''), toHim: String(form.get('toHim') ?? ''), timeoutHours: Number(form.get('timeout') ?? 0) };
    const res = await decideReport({ accountId: me.accountId, role: me.role }, id, decision, note, ruling);
    if (!res.ok && (res.reason === 'review_queue' || res.reason === 'cannot_check')) return fail(res.reason === 'review_queue' ? 409 : 503, { message: LEFT_ALONE[res.reason] }); // L976
    if (!res.ok && res.reason === 'taken') return fail(409, { message: 'Another moderator is reading that report now. Nothing changed.' }); // L839
    if (!res.ok) return fail(res.reason === 'forbidden' ? 403 : 400, { message: res.reason === 'own' ? 'This is about you, so a different moderator decides. Nothing changed.' : res.reason === 'needs_note' ? `This was reported ${mod.noteWhenReported} times or more. To keep it, write why in your note. Nothing changed.` : res.reason === 'bad_request' ? 'To remove something, pick the rule; "Another rule" needs a line he will read (up to 300 characters each).' : 'That report is no longer open.' });
    await recordDecision(id, decision).catch(() => {}); // L75: did it match the AI suggestion? never blocks the decision
    return { decided: decision };
  }
};
