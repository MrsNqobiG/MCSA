import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L613 (session C, step 3: Firesides). Screens List v1: N7 "Start a Fireside" is a request; staff approve it and assign a
 * room moderator (Δ077); names are life-and-interest words, never diagnosis, and moderators approve them (Δ138). MJ-04:
 * the rules (house rules until the moderator writes his own) and pins; only moderators and verified experts pin. N11: the
 * weekly Fireside banner (upcoming / live / ended; it does not start without its moderator). Join and leave are silent
 * (H7, H14): nobody is told. Challenges, crews and huddles are NOT here (they wait for the operator). Real DB; first.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 firesides-community SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('Firesides: request, rules and pins, weekly banner, silent join/leave', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let fc: typeof import('../../src/lib/server/fireside-community');
  let owner: pg.Pool;

  const join = async (role: 'member' | 'expert' = 'member') => {
    const handle = 'FC_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle, role: role as string };
  };
  const moderator = async () => {
    const m = await join();
    await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [m.accountId]);
    return { ...m, role: 'moderator' };
  };
  const notifications = async (accountId: string) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1`, [accountId])).rows.length;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    fc = await import('../../src/lib/server/fireside-community');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    await posts.ensureRooms();
    return async () => { await owner.end(); };
  });

  it('N7: a man asks for a Fireside; he sees it waiting; a staff approval assigns a moderator and opens the room', async () => {
    const a = await join(), mod = await moderator();
    const name = 'New Dads ' + randomBytes(2).toString('hex');
    const r = await fc.requestFireside(a.accountId, { name, purpose: 'For men with a baby under one.', language: 'English' });
    if (!r.ok) throw new Error('request failed: ' + r.reason);
    // F215: the same words again (his phone never got the answer): the same request, not a second one
    expect(await fc.requestFireside(a.accountId, { name, purpose: 'For men with a baby under one.', language: 'English' })).toEqual(r);
    expect(await fc.myRequests(a.accountId)).toEqual([expect.objectContaining({ name, status: 'requested', reason: null })]);
    expect((await fc.openRequests({ accountId: mod.accountId, role: 'moderator' })).some((x) => x.id === r.id)).toBe(true);
    const ok = await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'approved', moderatorHandle: mod.handle, note: 'Good name, clear purpose.', description: 'A room for this part of life.' });
    if (!ok.ok) throw new Error('decide failed: ' + ok.reason);
    const mine = (await fc.myRequests(a.accountId))[0];
    expect(mine.status).toBe('approved');
    expect(mine.roomId).toMatch(/^c-/);
    const room = (await owner.query(`SELECT name, tier, held_by FROM operational.rooms WHERE id = $1`, [mine.roomId])).rows[0];
    expect(room).toEqual({ name, tier: 'open', held_by: mod.accountId });
    // the new room is a real room: he can join it and post in it
    expect(await posts.joinRoom(a.accountId, mine.roomId!)).toBe(true);
    expect((await posts.createPost({ accountId: a.accountId, roomId: mine.roomId!, body: 'Howzit' })).ok).toBe(true);
    expect((await fc.communityRooms()).some((x) => x.id === mine.roomId && x.name === name)).toBe(true);
    expect((await fc.communityRooms()).some((x) => x.id.startsWith('fs-') || x.id === 'bmj')).toBe(false); // never a Fireside or the sensitive room
  });

  it('N60: staff ask for changes; it leaves the queue, he reads what to change and sends the same request again; only his own, only once asked, never a second one', async () => {
    const a = await join(), other = await join(), mod = await moderator(), staff = { accountId: mod.accountId, role: 'moderator' };
    const tag = randomBytes(2).toString('hex'), first = { name: 'Dads ' + tag, purpose: 'For dads who are new to this.', language: 'English' };
    const r = await fc.requestFireside(a.accountId, first); if (!r.ok) throw new Error(r.reason);
    const better = { name: 'New Dads ' + tag, purpose: 'For men with a baby under one.', language: 'isiZulu' };
    expect(await fc.changeRequest(a.accountId, r.id, better)).toEqual({ ok: false, reason: 'not_found' }); // nobody asked: he can't swap the words while somebody reads them
    expect(await fc.decideRequest(staff, r.id, { decision: 'changes', note: ' ' })).toEqual({ ok: false, reason: 'note_required' });
    expect(await fc.decideRequest({ accountId: other.accountId, role: 'member' }, r.id, { decision: 'changes', note: 'x' })).toEqual({ ok: false, reason: 'forbidden' });
    expect(await fc.decideRequest(staff, r.id, { decision: 'changes', note: 'Say how old the babies are.' })).toEqual({ ok: true });
    expect((await fc.myRequests(a.accountId))[0]).toMatchObject({ id: r.id, status: 'changes', reason: 'Say how old the babies are.' });
    expect((await fc.openRequests(staff)).some((x) => x.id === r.id)).toBe(false);
    expect(await fc.decideRequest(staff, r.id, { decision: 'declined', note: 'no' })).toEqual({ ok: false, reason: 'not_found' }); // it is with him now
    expect(await fc.changeRequest(other.accountId, r.id, better)).toEqual({ ok: false, reason: 'not_found' });
    expect(await fc.changeRequest(a.accountId, r.id, { ...better, name: '<b>' })).toEqual({ ok: false, reason: 'bad_name' });
    expect(await Promise.all([fc.changeRequest(a.accountId, r.id, better), fc.changeRequest(a.accountId, r.id, better)])).toEqual([{ ok: true, id: r.id }, { ok: true, id: r.id }]); // pressed twice: once
    expect(await fc.myRequests(a.accountId)).toEqual([expect.objectContaining({ id: r.id, ...better, status: 'requested' })]);
    expect((await fc.openRequests(staff)).find((x) => x.id === r.id)).toMatchObject({ ...better, asked: 'Say how old the babies are.' });
    expect((await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND why = 'fireside_request'`, [a.accountId])).rows).toEqual([{ text: 'The team asks you to change something in your Fireside request. Their note is on it.' }]);
    const events = (await owner.query(`SELECT event_type, meta FROM audit.log WHERE meta->>'requestId' = $1 ORDER BY id`, [r.id])).rows;
    expect(events.map((e) => e.event_type)).toEqual(['fireside.requested', 'fireside.request_decided', 'fireside.request_changed']);
    expect(JSON.stringify(events)).not.toMatch(/babies|baby/); // ids only
  });

  it('N7: declined with a reason he can read; a member can never decide; approval needs a real moderator to hold it', async () => {
    const a = await join(), b = await join(), mod = await moderator();
    const r = await fc.requestFireside(a.accountId, { name: 'After the Loss ' + randomBytes(2).toString('hex'), purpose: 'For men grieving.', language: 'isiZulu' });
    if (!r.ok) throw new Error('request failed');
    for (const role of ['member', 'expert']) expect(await fc.decideRequest({ accountId: b.accountId, role }, r.id, { decision: 'declined', note: 'no' })).toEqual({ ok: false, reason: 'forbidden' });
    expect(await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'approved', moderatorHandle: b.handle, note: 'x', description: 'A room for this part of life.' })).toEqual({ ok: false, reason: 'not_a_moderator' });
    expect(await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'declined', note: '' })).toEqual({ ok: false, reason: 'note_required' });
    expect((await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'declined', note: 'A room like this already exists: Fatherhood.' })).ok).toBe(true);
    expect((await fc.myRequests(a.accountId))[0]).toMatchObject({ status: 'declined', reason: 'A room like this already exists: Fatherhood.', roomId: null });
  });

  it('N7: a name that is too short, too long, or not words is refused; three open requests at most', async () => {
    const a = await join();
    expect(await fc.requestFireside(a.accountId, { name: 'ab', purpose: 'x', language: 'English' })).toEqual({ ok: false, reason: 'bad_name' });
    expect(await fc.requestFireside(a.accountId, { name: 'x'.repeat(41), purpose: 'x', language: 'English' })).toEqual({ ok: false, reason: 'bad_name' });
    expect(await fc.requestFireside(a.accountId, { name: '<b>bold</b>', purpose: 'x', language: 'English' })).toEqual({ ok: false, reason: 'bad_name' });
    for (let i = 0; i < 3; i++) expect((await fc.requestFireside(a.accountId, { name: 'Room ' + i + ' ' + randomBytes(2).toString('hex'), purpose: 'x', language: 'English' })).ok).toBe(true);
    expect(await fc.requestFireside(a.accountId, { name: 'One more room', purpose: 'x', language: 'English' })).toEqual({ ok: false, reason: 'too_many_open' });
  });

  it('MJ-04: house rules until the room moderator writes his own; only he (or staff) may; anyone reads them', async () => {
    const a = await join(), mod = await moderator(), other = await moderator();
    const r = await fc.requestFireside(a.accountId, { name: 'Shift Workers ' + randomBytes(2).toString('hex'), purpose: 'Night shift men.', language: 'English' });
    if (!r.ok) throw new Error('request failed');
    await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'approved', moderatorHandle: mod.handle, note: 'ok', description: 'A room for this part of life.' });
    const roomId = (await fc.myRequests(a.accountId))[0].roomId!;
    const before = await fc.rulesAndPins(roomId);
    expect(before.rules).toEqual(fc.HOUSE_RULES);
    expect(before.heldBy).toBe(mod.handle);
    expect(await fc.setRules({ accountId: a.accountId, role: 'member' }, roomId, ['Be kind.'])).toEqual({ ok: false, reason: 'forbidden' });
    expect(await fc.setRules({ accountId: other.accountId, role: 'moderator' }, roomId, ['Be kind.'])).toEqual({ ok: false, reason: 'forbidden' }); // not his room
    expect(await fc.setRules({ accountId: mod.accountId, role: 'moderator' }, roomId, ['Be kind.', 'Nights are hard; say so.'])).toEqual({ ok: true });
    expect((await fc.rulesAndPins(roomId)).rules).toEqual(['Be kind.', 'Nights are hard; say so.']);
    expect(await fc.setRules({ accountId: mod.accountId, role: 'moderator' }, roomId, Array(11).fill('x'))).toEqual({ ok: false, reason: 'bad_rules' });
  });

  it('MJ-04: pins: a post of the room or a titled resource; only the room moderator or a verified expert; never a member', async () => {
    const a = await join(), mod = await moderator(), ex = await join('expert');
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [ex.accountId]);
    const p = await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'A good one to keep.' });
    if (!p.ok) throw new Error('post failed');
    await owner.query(`UPDATE operational.rooms SET held_by = $2 WHERE id = $1`, ['father', mod.accountId]);
    try {
    expect(await fc.pin({ accountId: a.accountId, role: 'member' }, 'father', { postId: p.postId })).toEqual({ ok: false, reason: 'forbidden' });
    expect(await fc.pin({ accountId: mod.accountId, role: 'moderator' }, 'father', { postId: p.postId })).toMatchObject({ ok: true });
    expect(await fc.pin({ accountId: ex.accountId, role: 'expert' }, 'father', { title: 'Talking to your kids about money' })).toMatchObject({ ok: true });
    expect(await fc.pin({ accountId: ex.accountId, role: 'expert' }, 'father', { title: 'x', url: 'javascript:alert(1)' })).toEqual({ ok: false, reason: 'bad_pin' });
    const pins = (await fc.rulesAndPins('father')).pins;
    expect(pins.map((x) => x.title)).toEqual(expect.arrayContaining(['A good one to keep.', 'Talking to your kids about money']));
    const one = pins.find((x) => x.title === 'Talking to your kids about money')!;
    // F255: one place up; not by a member or an expert, not past the top; two presses at once end in a whole list
    const names = async () => (await fc.rulesAndPins('father')).pins.map((x) => x.id), m = { accountId: mod.accountId, role: 'moderator' }, was = await names(), top = was.filter((x) => x !== one.id);
    for (const who of [{ accountId: a.accountId, role: 'member' }, { accountId: ex.accountId, role: 'expert' }]) expect(await fc.pinUp(who, one.id)).toEqual({ ok: false, reason: 'forbidden' });
    expect(was.at(-1)).toBe(one.id); expect(await fc.pinUp(m, one.id)).toEqual({ ok: true }); expect((await names()).indexOf(one.id)).toBe(was.length - 2); while ((await fc.pinUp(m, one.id)).ok); expect(await names()).toEqual([one.id, ...top]); expect(await fc.pinUp(m, one.id)).toEqual({ ok: false, reason: 'first' });
    await Promise.all([fc.pinUp(m, top[0]), fc.pinUp(m, one.id), fc.pinUp(m, top[0])]); expect((await names()).sort()).toEqual([...was].sort()); expect(await fc.pinUp(m, '00000000-0000-4000-8000-000000000000')).toEqual({ ok: false, reason: 'not_found' });
    expect((await owner.query('SELECT count(*)::int n FROM operational.room_pins WHERE room_id = $1 AND captured_at > now() - interval \'1 hour\'', ['father'])).rows[0].n).toBeGreaterThan(1);
    expect(await fc.unpin({ accountId: a.accountId, role: 'member' }, one.id)).toEqual({ ok: false, reason: 'forbidden' });
    expect(await fc.unpin({ accountId: mod.accountId, role: 'moderator' }, one.id)).toEqual({ ok: true });
    expect(await fc.pin({ accountId: mod.accountId, role: 'moderator' }, 'bmj', { title: 'x' })).toEqual({ ok: false, reason: 'forbidden' }); // he does not hold it
    } finally { await owner.query(`UPDATE operational.rooms SET held_by = NULL WHERE id = 'father'`); }
  });

  it('security review of L613: a Trusted post is never pinned or shown as a pin; an expert pins only in an open room', async () => {
    const a = await join(), mod = await moderator(), ex = await join('expert');
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [ex.accountId]);
    await owner.query(`UPDATE operational.rooms SET held_by = $2 WHERE id = $1`, ['money', mod.accountId]);
    try {
    const t = await posts.createPost({ accountId: a.accountId, roomId: 'money', body: 'Only for men I have messaged.', visibility: 'trusted' });
    if (!t.ok) throw new Error('post failed');
    expect(await fc.pin({ accountId: mod.accountId, role: 'moderator' }, 'money', { postId: t.postId })).toEqual({ ok: false, reason: 'not_found' });
    // a pin made before the post became Trusted never shows its words
    const pub = await posts.createPost({ accountId: a.accountId, roomId: 'money', body: 'Public words, later made trusted.' });
    if (!pub.ok) throw new Error('post failed');
    expect((await fc.pin({ accountId: mod.accountId, role: 'moderator' }, 'money', { postId: pub.postId })).ok).toBe(true);
    await owner.query(`UPDATE operational.posts SET visibility = 'trusted' WHERE id = $1`, [pub.postId]);
    expect((await fc.rulesAndPins('money')).pins.some((x) => x.title.includes('later made trusted'))).toBe(false);
    expect(await fc.pin({ accountId: ex.accountId, role: 'expert' }, 'bmj', { title: 'A resource' })).toEqual({ ok: false, reason: 'forbidden' });
    expect(await fc.pin({ accountId: ex.accountId, role: 'expert' }, 'fs-lgbtq', { title: 'A resource' })).toEqual({ ok: false, reason: 'forbidden' });
    expect((await fc.pin({ accountId: ex.accountId, role: 'expert' }, 'money', { title: 'A resource' })).ok).toBe(true);
    } finally { await owner.query(`UPDATE operational.rooms SET held_by = NULL WHERE id = 'money'`); }
  });

  it('N11: the weekly banner: upcoming, live within the hour, ended; it does not start without its moderator', async () => {
    const a = await join(), mod = await moderator();
    const r = await fc.requestFireside(a.accountId, { name: 'Sunday Fathers ' + randomBytes(2).toString('hex'), purpose: 'Weekly.', language: 'English' });
    if (!r.ok) throw new Error('request failed');
    await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'approved', moderatorHandle: mod.handle, note: 'ok', description: 'A room for this part of life.' });
    const roomId = (await fc.myRequests(a.accountId))[0].roomId!;
    expect(await fc.weeklyBanner(roomId)).toBeNull(); // none set
    expect(await fc.setRitual({ accountId: mod.accountId, role: 'moderator' }, roomId, { weekday: 0, time: '19:00', questions: ['What went well?', 'What was hard?', 'What next?'] })).toEqual({ ok: true });
    const sunday1900 = new Date('2026-11-15T17:00:00Z'); // Sunday 19:00 SAST
    expect((await fc.weeklyBanner(roomId, new Date(sunday1900.getTime() - 86400000)))?.state).toBe('upcoming');
    // F10: it runs only once its moderator has opened it, and only in its own hour
    const boss = { accountId: mod.accountId, role: 'moderator' }, other = await moderator(), t = (min: number) => new Date(sunday1900.getTime() + min * 60000), at = async (min: number) => (await fc.weeklyBanner(roomId, t(min)))?.state;
    expect(await at(10)).toBe('no_moderator');
    expect(await at(61)).toBe('upcoming'); // he never came: it did not happen, so it did not "end"
    expect((await fc.weeklyBanner(roomId, t(61)))?.startsAt).toBe(t(7 * 24 * 60).toISOString());
    expect(await fc.runWeekly({ accountId: other.accountId, role: 'moderator' }, roomId, true, t(5))).toEqual({ ok: false, reason: 'forbidden' });
    expect(await fc.runWeekly({ accountId: other.accountId, role: 'admin' }, roomId, true, t(5))).toEqual({ ok: false, reason: 'forbidden' }); // the page says "the moderator is here": an admin can't stand in
    expect(await fc.runWeekly({ accountId: a.accountId, role: 'member' }, roomId, true, t(5))).toEqual({ ok: false, reason: 'forbidden' });
    for (const early of [-1, 60]) expect(await fc.runWeekly(boss, roomId, true, t(early))).toEqual({ ok: false, reason: 'not_now' });
    expect((await Promise.all([fc.runWeekly(boss, roomId, true, t(5)), fc.runWeekly(boss, roomId, true, t(5))])).filter((r) => r.ok)).toHaveLength(1);
    expect(await at(10)).toBe('live');
    const move = (weekday: number, time: string, min: number) => fc.setRitual(boss, roomId, { weekday, time, questions: ['1?', '2?', '3?'] }, t(min));
    for (const [d, h] of [[1, '19:00'], [0, '19:30'], [0, '21:00']] as const) expect(await move(d, h, 20)).toEqual({ ok: false, reason: 'ran_today' }); // the men are in it
    expect(await move(0, '19:00', 20)).toEqual({ ok: true }); // the questions may change
    expect((await fc.weeklyBanner(roomId, t(21)))).toMatchObject({ state: 'live', held: true, questions: ['1?', '2?', '3?'] });
    expect(await at(64)).toBe('live'); // an hour from when he opened it
    expect(await at(66)).toBe('ended');
    expect(await at(24 * 60)).toBe('upcoming');
    expect(await fc.runWeekly(boss, roomId, false, t(30))).toEqual({ ok: true });
    expect(await at(29)).toBe('live');
    expect(await at(31)).toBe('ended');
    expect(await fc.runWeekly(boss, roomId, false, t(32))).toEqual({ ok: false, reason: 'not_now' });
    expect(await fc.runWeekly(boss, roomId, true, t(33))).toEqual({ ok: false, reason: 'not_now' });
    expect(await move(0, '21:00', 40)).toEqual({ ok: false, reason: 'ran_today' });
    expect(await move(1, '20:00', 24 * 60)).toEqual({ ok: true }); // the next day it may move
    expect(await move(0, '19:00', 24 * 60)).toEqual({ ok: true });
    expect((await fc.weeklyBanner(roomId, sunday1900))?.questions).toEqual(['1?', '2?', '3?']);
    await owner.query(`UPDATE operational.rooms SET held_by = NULL WHERE id = $1`, [roomId]);
    expect((await fc.weeklyBanner(roomId, new Date(sunday1900.getTime() + 10 * 60000)))).toMatchObject({ state: 'no_moderator', held: false });
  });

  it('safety review of L616: a staff account that decided a request can still be deleted; his export carries his requests', async () => {
    const rights = await import('../../src/lib/server/rights');
    const a = await join(), mod = await moderator();
    const r = await fc.requestFireside(a.accountId, { name: 'Gone Mod Room ' + randomBytes(2).toString('hex'), purpose: 'x', language: 'English' });
    if (!r.ok) throw new Error('request failed');
    await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'declined', note: 'Not this time.' });
    const out = (await rights.exportData(a.accountId)) as unknown as { firesideRequests: unknown[] };
    expect(out.firesideRequests).toEqual([expect.objectContaining({ status: 'declined', reason: 'Not this time.' })]);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [mod.accountId]); // must not throw
    expect((await fc.myRequests(a.accountId))[0]).toMatchObject({ status: 'declined', reason: 'Not this time.' });
  });

  it('pins are capped per room', async () => {
    const a = await join(), mod = await moderator();
    const r = await fc.requestFireside(a.accountId, { name: 'Pin Cap ' + randomBytes(2).toString('hex'), purpose: 'x', language: 'English' });
    if (!r.ok) throw new Error('request failed');
    await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'approved', moderatorHandle: mod.handle, note: 'ok', description: 'A room for this part of life.' });
    const roomId = (await fc.myRequests(a.accountId))[0].roomId!;
    for (let i = 0; i < fc.MAX_PINS; i++) expect((await fc.pin({ accountId: mod.accountId, role: 'moderator' }, roomId, { title: 'Pin ' + i })).ok).toBe(true);
    expect(await fc.pin({ accountId: mod.accountId, role: 'moderator' }, roomId, { title: 'One too many' })).toEqual({ ok: false, reason: 'too_many_pins' });
  });

  it('security review (differential, 11 Nov): the public description is the moderator\'s words, never his note to staff', async () => {
    const a = await join(), mod = await moderator();
    const r = await fc.requestFireside(a.accountId, { name: 'Quiet Purpose ' + randomBytes(2).toString('hex'), purpose: 'PRIVATE NOTE: I lost my brother in March.', language: 'English' });
    if (!r.ok) throw new Error('request failed');
    expect(await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'approved', moderatorHandle: mod.handle, note: 'ok' })).toEqual({ ok: false, reason: 'description_required' });
    expect((await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'approved', moderatorHandle: mod.handle, note: 'ok', description: 'For men living with loss.' })).ok).toBe(true);
    const roomId = (await fc.myRequests(a.accountId))[0].roomId!;
    const room = (await fc.communityRooms()).find((x) => x.id === roomId)!;
    expect(room.desc).toBe('For men living with loss.');
    expect(JSON.stringify(await fc.communityRooms())).not.toContain('PRIVATE NOTE');
  });

  it('security review: a room opened from a request is never on a profile or in a notification line unless he chooses', async () => {
    const prefs = await import('../../src/lib/server/room-prefs');
    const notif = await import('../../src/lib/server/notifications');
    const a = await join(), mod = await moderator(), viewer = await join();
    const r = await fc.requestFireside(a.accountId, { name: 'After the Loss ' + randomBytes(2).toString('hex'), purpose: 'grief', language: 'English' });
    if (!r.ok) throw new Error('request failed');
    await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'approved', moderatorHandle: mod.handle, note: 'ok', description: 'For men living with loss.' });
    const roomId = (await fc.myRequests(a.accountId))[0].roomId!;
    await posts.joinRoom(a.accountId, roomId);
    expect(await prefs.getPrefs(a.accountId, roomId)).toMatchObject({ showOnProfile: false });
    expect(await prefs.profileRooms(viewer.accountId, a.handle)).toEqual({ ok: true, rooms: [], blockedByMe: false, province: null, languages: [], scene: null, aims: [] });
    expect((await prefs.setPref(a.accountId, roomId, 'showOnProfile', true)).ok).toBe(true); // his choice
    expect((await prefs.profileRooms(viewer.accountId, a.handle) as { rooms: string[] }).rooms).toEqual([roomId]);
    expect(notif.roomForLine({ id: roomId, name: 'After the Loss', sensitive: false })).toBeNull();
  });

  it('security review: a pinned post goes quiet once its author asks for deletion', async () => {
    const a = await join(), mod = await moderator();
    const p = await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'Words of a man who will leave.' });
    if (!p.ok) throw new Error('post failed');
    await owner.query('UPDATE operational.rooms SET held_by = $2 WHERE id = $1', ['father', mod.accountId]);
    try {
      expect((await fc.pin({ accountId: mod.accountId, role: 'moderator' }, 'father', { postId: p.postId })).ok).toBe(true);
      expect((await fc.rulesAndPins('father')).pins.some((x) => x.title.includes('man who will leave'))).toBe(true);
      await owner.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [a.accountId]);
      expect((await fc.rulesAndPins('father')).pins.some((x) => x.title.includes('man who will leave'))).toBe(false);
    } finally { await owner.query("UPDATE operational.rooms SET held_by = NULL WHERE id = 'father'"); }
  });

  it('join and leave are silent: nobody, the moderator included, is told', async () => {
    const a = await join(), mod = await moderator(), watcher = await join();
    const r = await fc.requestFireside(a.accountId, { name: 'Quiet Room ' + randomBytes(2).toString('hex'), purpose: 'x', language: 'English' });
    if (!r.ok) throw new Error('request failed');
    await fc.decideRequest({ accountId: mod.accountId, role: 'moderator' }, r.id, { decision: 'approved', moderatorHandle: mod.handle, note: 'ok', description: 'A room for this part of life.' });
    const roomId = (await fc.myRequests(a.accountId))[0].roomId!;
    await posts.joinRoom(watcher.accountId, roomId);
    const before = await notifications(mod.accountId) + await notifications(watcher.accountId);
    await posts.joinRoom(a.accountId, roomId);
    await posts.leaveRoom(a.accountId, roomId);
    // control (tests review): a reply to the watcher's post DOES notify him, so the silence about join/leave is real
    const wp = await posts.createPost({ accountId: watcher.accountId, roomId, body: 'watcher post' });
    if (!wp.ok) throw new Error('post failed');
    await posts.createPost({ accountId: mod.accountId, roomId, body: 'a reply', parentId: wp.postId });
    await expect.poll(async () => (await notifications(mod.accountId)) + (await notifications(watcher.accountId)), { timeout: 5000 }).toBe(before + 1);
  });
});
