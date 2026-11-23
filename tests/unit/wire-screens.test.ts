// Session C (L601 onwards): the design's screens driven through wire.js with a fake host — what each control really does.
import { describe, it, expect } from 'vitest';
import { Component, PEOPLE } from '../../src/lib/mockup/logic.js';
import { wire } from '../../src/lib/mockup-runtime/wire.js';
import triageCfg from '../../config/triage.v0.json';

type Call = [string, ...unknown[]];
export function harness(o: { signedIn?: boolean; start?: string } = {}) {
  const calls: Call[] = [];
  const rec = (name: string) => (...a: unknown[]) => { calls.push([name, ...a]); };
  const host: Record<string, unknown> = new Proxy({}, {
    get: (_t, k: string) => {
      if (k === 'signedIn') return () => o.signedIn ?? true;
      if (k === 'whenSessionKnown') return (fn: () => void) => fn();
      if (k === 'hintedOffline') return () => false;
      return rec(k);
    }
  });
  const logic = wire(new Component({ startScreen: o.start ?? 'home', startOverlay: '', boardMode: true, dmUnlocked: true, rallyTiming: 'tiered' }), host as never);
  return { logic, calls, v: () => logic.renderVals() };
}

describe('W2 A14 Profile: "Your rooms" are the rooms he joined', () => {
  it('a man in one room sees that one room', () => {
    const { logic, v } = harness({ start: 'profile' });
    logic.setState({ x_myRooms: ['money'] });
    expect(v().myRooms.map((r: { name: string }) => r.name)).toEqual(['Money & Work']);
  });
  it('in no room: one row says so and opens the rooms list', () => {
    const { logic, v } = harness({ start: 'profile' });
    logic.setState({ x_myRooms: [] });
    const rows = v().myRooms;
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toMatch(/no rooms yet/i);
    rows[0].open();
    expect(logic.state.screen).toBe('rooms');
  });
  it('a private Fireside he joined is never listed on his profile (Fireside privacy rule)', () => {
    const { logic, v } = harness({ start: 'profile' });
    logic.setState({ x_myRooms: ['father', 'fs-lgbtq'] });
    const names = v().myRooms.map((r: { name: string }) => r.name);
    expect(names).toEqual(['Fatherhood']);
  });
  it('the counts are his real ones, not the design\'s 24 / 128 / 3', () => {
    const { logic, v } = harness({ start: 'profile' });
    logic.setState({ x_myRooms: ['father', 'money', 'fs-lgbtq', 'bmj', 'not-a-room'], x_stats: { posts: 5, respectGiven: 2 } });
    expect(v().stats.map((s: { n: string }) => s.n)).toEqual(['5', '2', '2']); // the count is the rows shown
    expect(v().myRooms.map((r: { name: string }) => r.name)).toEqual(['Fatherhood', 'Money & Work']);
  });
  it("counts not known (the server could not count): a dash, never the design's invented numbers", () => {
    const { logic, v } = harness({ start: 'profile' });
    logic.setState({ x_myRooms: ['father'], x_stats: null });
    expect(v().stats.map((s: { n: string }) => s.n)).toEqual(['—', '—', '1']);
  });
  it("signed out: the design's own rows stay (the screen carries DEMO DATA)", () => {
    const { logic, v } = harness({ start: 'profile', signedIn: false });
    logic.setState({ x_myRooms: ['money'] });
    expect(v().myRooms.map((r: { name: string }) => r.name)).toEqual(['Fatherhood', 'Mental Health', 'Relationships']);
  });
});

describe('W3 A15 Member: Report sends his handle, never a display name', () => {
  it('on a demo member: the demo notice, nothing filed', () => {
    const { logic, calls, v } = harness({ start: 'member' });
    logic.setState({ memberId: 'thabo' });
    v().reportMember();
    expect(calls.map((c) => c[0])).toEqual(['reportDemo']);
  });
  it('on a real member: his handle, even where the phone holds a different display name for him', () => {
    const { logic, calls, v } = harness({ start: 'member' });
    logic.setState({ memberId: 'u:Lindani_7' });
    (PEOPLE as unknown as Record<string, { name: string; av: string; mood: string }>)['u:Lindani_7'] = { name: 'Lindani the Display Name', av: '/avatars/a4.png', mood: '' };
    v().reportMember();
    expect(calls).toEqual([['report', { kind: 'member', ref: 'Lindani_7', roomId: null }]]);
  });
  it('a real member\'s profile shows no invented words, and only his open-room posts the phone holds', () => {
    const { logic, v } = harness({ start: 'member' });
    logic.setState({
      memberId: 'u:Lindani_7',
      posts: [
        { id: 'r:1', real: true, who: 'u:Lindani_7', room: 'Fatherhood', roomId: 'father', time: '2h', text: 'Open words', respectN: 0, solN: 0, respectAvs: [], solAvs: [] },
        { id: 'r:2', real: true, who: 'u:Lindani_7', room: 'Better Man Journey', roomId: 'bmj', time: '1h', text: 'Hidden words', respectN: 0, solN: 0, respectAvs: [], solAvs: [] }
        , ...logic.state.posts.filter((p: { real?: boolean }) => !p.real)
      ]
    });
    const m = v().member;
    expect(m.name).toBe('Lindani_7');
    expect(m.bio).toBe('');
    expect(m.meta).not.toMatch(/Soweto|March/);
    expect(m.posts.map((p: { text: string }) => p.text)).toEqual(['Open words']);
    expect(m.rooms).toEqual([]); // L607: rooms come from the server (what he chose to show), none until it answers
  });
  it('Message on a real member opens (or asks for) a real thread', () => {
    const { logic, calls, v } = harness({ start: 'member' });
    logic.setState({ memberId: 'u:Lindani_7' });
    v().member.message();
    expect(calls).toEqual([['openDm', 'Lindani_7', true]]);
  });
});

describe('W4 A12 Rally: Solidarity on a real rally is saved', () => {
  const rally = { post: { id: 'p9', handle: 'Lindani_7', room: 'Fatherhood', roomId: 'father', body: 'Server words', createdAt: new Date().toISOString(), asked: 2, byAuthor: false, solidarityN: 3, solidarityBy: [] }, timing: {}, words: [] };
  const feedPost = { id: 'r:p9', real: true, who: 'u:Lindani_7', room: 'Fatherhood', roomId: 'father', time: '2h', text: 'Feed words', respectN: 0, solN: 3, respectAvs: [], solAvs: [], rally: true };
  it('the rally post from the feed: the design toggles, and the save goes to the server', () => {
    const { logic, calls, v } = harness({ start: 'rally' });
    logic.setState({ rallyId: 'r:p9', x_rallyFor: 'p9', x_rally: rally, posts: [feedPost, ...logic.state.posts] });
    calls.length = 0;
    v().rallyPost.solidarity();
    expect(calls).toContainEqual(['react', 'p9', 'solidarity', true]);
    expect(logic.state.reacted['r:p9'].sol).toBe(true);
  });
  it('a rally whose post is not in the feed shows the SERVER\'s post, never the design\'s fallback, and saves', () => {
    const { logic, calls, v } = harness({ start: 'rally' });
    logic.setState({ rallyId: 'r:p9', x_rallyFor: 'p9', x_rally: rally });
    const rp = v().rallyPost;
    expect(rp.text).toBe('Server words');
    expect(rp.name).toBe('Lindani_7');
    calls.length = 0;
    rp.solidarity();
    expect(calls).toContainEqual(['react', 'p9', 'solidarity', true]);
  });
});

describe('W5 S1 Settings: the language is kept on this phone', () => {
  it('a picked language is stored, and a fresh start reads it back; an unknown value is ignored', () => {
    const store = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, x: string) => store.set(k, x), removeItem: (k: string) => store.delete(k), clear: () => store.clear() };
    try {
    const a = harness({ start: 'settings' });
    a.v().langs.find((l: { label: string }) => l.label.startsWith('isiZulu')).pick();
    expect(store.get('mcsa.lang')).toBe('isiZulu');
    expect(harness({ start: 'settings' }).logic.state.lang).toBe('isiZulu');
    store.set('mcsa.lang', '<script>');
    expect(harness({ start: 'settings' }).logic.state.lang).toBe('EN');
    store.clear(); // log-out clears storage (MockupApp wipeDevice): English again
    expect(harness({ start: 'settings' }).logic.state.lang).toBe('EN');
    store.set('mcsa.lang', 'xx');
    expect(harness({ start: 'settings' }).logic.state.lang).toBe('EN');
    } finally { delete (globalThis as { localStorage?: unknown }).localStorage; }
  });
});

describe('W6 A18 Room settings: the switches are his, saved per room', () => {
  const at = (v: { roomSettings: { title: string }[] }, t: RegExp) => v.roomSettings.find((r) => t.test(r.title)) as unknown as { toggle: () => void; knobLeft: string };
  it('opening the screen asks for his switches for this room, once', async () => {
    const { logic, calls, v } = harness({ start: 'roomSettings' });
    logic.setState({ roomId: 'money' });
    v(); v();
    await Promise.resolve();
    expect(calls.filter((c) => c[0] === 'loadRoomPrefs')).toEqual([['loadRoomPrefs', 'money']]);
  });
  it('the switches show what the server holds (colour off by default) and a tap saves that switch', () => {
    const { logic, calls, v } = harness({ start: 'roomSettings' });
    logic.setState({ roomId: 'money', x_roomPrefs: { money: { notify: true, moodRing: false, showOnProfile: true } } });
    expect(at(v(), /colour/).knobLeft).toBe('3px');
    expect(at(v(), /Notify/).knobLeft).toBe('23px');
    calls.length = 0;
    at(v(), /Notify/).toggle();
    at(v(), /colour/).toggle();
    at(v(), /profile/).toggle();
    expect(calls).toEqual([['saveRoomPref', 'money', 'notify', false], ['saveRoomPref', 'money', 'moodRing', true], ['saveRoomPref', 'money', 'showOnProfile', false]]);
  });
  it('"Let members message me" saves nothing and says why', () => {
    const { logic, calls, v } = harness({ start: 'roomSettings' });
    logic.setState({ roomId: 'money', x_roomPrefs: { money: { notify: true, moodRing: false, showOnProfile: true } } });
    calls.length = 0;
    at(v(), /message me/).toggle();
    expect(calls.map((c) => c[0])).toEqual(['info']);
  });
  it('in the sensitive room "Show on my profile" stays off and cannot be turned on', () => {
    const { logic, calls, v } = harness({ start: 'roomSettings' });
    logic.setState({ roomId: 'bmj', x_roomPrefs: { bmj: { notify: true, moodRing: false, showOnProfile: true } } });
    expect(at(v(), /profile/).knobLeft).toBe('3px');
    calls.length = 0;
    at(v(), /profile/).toggle();
    expect(calls.map((c) => c[0])).toEqual(['info']);
  });
  it('signed out: a switch asks him to sign in', () => {
    const { logic, calls, v } = harness({ start: 'roomSettings', signedIn: false });
    logic.setState({ roomId: 'money' });
    calls.length = 0;
    at(v(), /Notify/).toggle();
    expect(calls.map((c) => c[0])).toEqual(['needSignIn']);
  });
});

describe('W6 A15: a real member\'s rooms come from the server (what he chose to show)', () => {
  it('asks once, then lists the rooms the server gave', async () => {
    const { logic, calls, v } = harness({ start: 'member' });
    logic.setState({ memberId: 'u:Lindani_7' });
    v(); v();
    await Promise.resolve();
    expect(calls.filter((c) => c[0] === 'loadMember')).toEqual([['loadMember', 'Lindani_7']]);
    logic.setState({ x_memberRooms: { Lindani_7: ['money'] } });
    expect(v().member.rooms).toEqual(['Money & Work']);
  });
});

describe('W7 A6 Stickers: a sent sticker is saved on a real post', () => {
  const realPost = { id: 'r:p7', real: true, who: 'u:Lindani_7', room: 'Fatherhood', roomId: 'father', time: '2h', text: 'Words', respectN: 0, solN: 0, respectAvs: [], solAvs: [] };
  it('on a real post: the tab\'s category and the sticker\'s number go to the server, and the sheet closes', () => {
    const { logic, calls, v } = harness({ start: 'home' });
    logic.setState({ posts: [realPost, ...logic.state.posts], overlay: 'sticker', stickerFor: 'r:p7', stickerTab: 2 });
    calls.length = 0;
    v().stickers[3].send();
    expect(calls).toEqual([['sendSticker', 'p7', 'Respect', 4]]);
    expect(logic.state.overlay).toBeNull();
  });
  it('on a demo post: nothing is sent', () => {
    const { logic, calls, v } = harness({ start: 'home' });
    const demo = logic.state.posts.find((p: { real?: boolean }) => !p.real);
    logic.setState({ overlay: 'sticker', stickerFor: demo.id, stickerTab: 0 });
    calls.length = 0;
    v().stickers[0].send();
    expect(calls).toEqual([]);
  });
  it('an expert is told experts answer in words, and nothing is sent', () => {
    const { logic, calls, v } = harness({ start: 'home' });
    logic.setState({ posts: [realPost, ...logic.state.posts], overlay: 'sticker', stickerFor: 'r:p7', stickerTab: 0, x_role: 'expert' });
    calls.length = 0;
    v().stickers[0].send();
    expect(calls.map((c) => c[0])).toEqual(['info']);
  });
  it('"Recently used" is his own, once known', () => {
    const { logic, v } = harness({ start: 'home' });
    logic.setState({ overlay: 'sticker', x_recentStickers: ['Light · 2'] });
    expect(v().recentStickers).toEqual(['Light · 2']);
  });
  it('in the Better Man Journey room the sent category is the allowed tab\'s, not the hidden one', () => {
    const { logic, calls, v } = harness({ start: 'home' });
    logic.setState({ posts: [{ ...realPost, roomId: 'bmj', room: 'Better Man Journey' }, ...logic.state.posts], overlay: 'sticker', stickerFor: 'r:p7', stickerTab: 4 }); // 'Celebrate' is not allowed there
    calls.length = 0;
    v().stickers[0].send();
    expect(calls).toEqual([['sendSticker', 'p7', 'I hear you', 1]]);
  });
});

describe('A5 Composer: the visibility pick is sent with Share', () => {
  for (const [pick, sent] of [['Room', 'room'], ['Public', 'public'], ['Trusted', 'trusted']] as const) {
    it(`${pick} → ${sent}`, () => {
      const { logic, calls, v } = harness({ start: 'composer' });
      logic.setState({ text: 'Hard week, majita', roomPick: 'money', visibility: pick, reqRally: false });
      calls.length = 0;
      v().share();
      expect(calls).toContainEqual(['savePost', { roomId: 'money', body: 'Hard week, majita', rally: false, visibility: sent }]);
    });
  }
  // L619: operator decision 25 Oct (OPERATOR_DECISIONS_2026-10-19.md "Default audience (A5/MJ-17)"): posts go to the
  // Majita wall by default; he can change it in place. The design's "Room. Default." is superseded.
  it('the default is the Majita wall (Public), and it is Public again for his next post', () => {
    const { logic, calls, v } = harness({ start: 'composer' });
    expect(logic.state.visibility).toBe('Public');
    logic.setState({ text: 'x', roomPick: 'father' });
    calls.length = 0;
    v().share();
    expect(calls).toContainEqual(['savePost', { roomId: 'father', body: 'x', rally: false, visibility: 'public' }]);
    expect(logic.state.visibility).toBe('Public');
  });
});

describe('A24 Book a session: real days and times for a real expert', () => {
  const avail = { days: [
    { dow: 'Wed', d: '11', date: '2026-11-11', times: ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'].map((time, i) => ({ time, at: '', off: i < 2 })) },
    { dow: 'Thu', d: '12', date: '2026-11-12', times: ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'].map((time, i) => ({ time, at: '', off: i === 3 })) }
  ] };
  it('asks for the expert\'s calendar once, then shows its days and which times are off', async () => {
    const { logic, calls, v } = harness({ start: 'book' });
    logic.setState({ expertId: 'real:Counsel_Z', bookDay: 0, bookTime: null });
    v(); v();
    await Promise.resolve();
    expect(calls.filter((c) => c[0] === 'loadAvailability')).toEqual([['loadAvailability', 'Counsel_Z']]);
    logic.setState({ x_avail: { Counsel_Z: avail } });
    expect(v().bookDays.map((d: { dow: string; d: string }) => d.dow + ' ' + d.d)).toEqual(['Wed 11', 'Thu 12']);
    expect(v().bookTimes.filter((t: { off: boolean }) => t.off).map((t: { label: string }) => t.label)).toEqual(['08:00', '10:00']);
    logic.setState({ bookDay: 1 });
    expect(v().bookTimes.filter((t: { off: boolean }) => t.off).map((t: { label: string }) => t.label)).toEqual(['14:00']);
  });
  it('an off time cannot be picked; Confirm sends the day and time the screen showed', () => {
    const { logic, calls, v } = harness({ start: 'book' });
    logic.setState({ expertId: 'real:Counsel_Z', bookDay: 1, bookTime: null, x_avail: { Counsel_Z: avail } });
    v().bookTimes[3].pick();
    expect(logic.state.bookTime).toBeNull();
    v().bookTimes[4].pick();
    calls.length = 0;
    v().confirmBooking();
    expect(calls).toEqual([['requestBooking', { expertHandle: 'Counsel_Z', mode: 'Call', day: 'Thu 12', time: '16:00' }]]);
  });
  it('a demo expert keeps the design\'s sample days, and Confirm books nothing', () => {
    const { logic, calls, v } = harness({ start: 'book' });
    logic.setState({ expertId: 'mokoena', bookTime: 1 });
    expect(v().bookDays[0].dow + ' ' + v().bookDays[0].d).toBe('Mon 15');
    calls.length = 0;
    v().confirmBooking();
    expect(calls.map((c) => c[0])).toEqual(['reportDemo']);
  });
});

describe('Staff views in the phone point at the real staff pages (E4, E5, D1–D3)', () => {
  it('a signed-in expert: E4 "Session" opens his next real session thread; a queue item opens /expert', () => {
    const { logic, calls, v } = harness({ start: 'expert' });
    logic.setState({ x_role: 'expert' });
    calls.length = 0;
    v().goSession();
    v().expertQueue[0].open();
    expect(calls).toEqual([['openSession'], ['openStaffPage', '/expert']]);
  });
  it('a signed-in moderator: D2 decisions and counts open /moderate; D3 escalation opens /review', () => {
    const { logic, calls, v } = harness({ start: 'mod' });
    logic.setState({ x_role: 'moderator' });
    calls.length = 0;
    v().modStats[1].go();
    const rq = v().rallyRequests.find((r: { open: boolean }) => r.open);
    rq.approve();
    v().goEscalation();
    expect(calls).toEqual([['openStaffPage', '/moderate'], ['openStaffPage', '/moderate'], ['openStaffPage', '/review']]);
  });
  it('a member (or signed out) keeps the design\'s labelled demo of these views', () => {
    const { logic, calls, v } = harness({ start: 'expert' });
    logic.setState({ x_role: 'member' });
    calls.length = 0;
    v().goSession();
    expect(calls.filter((c) => c[0] === 'openSession' || c[0] === 'openStaffPage')).toEqual([]);
    expect(logic.state.screen).toBe('session');
  });
});

describe('Firesides on the phone (L613)', () => {
  it('a room opened from an approved request joins the design\'s room list, once', async () => {
    const { addCommunityRooms } = await import('../../src/lib/mockup-runtime/wire.js');
    const { logic, v } = harness({ start: 'rooms' });
    addCommunityRooms([{ id: 'c-0123456789', name: 'New Dads', desc: 'For men with a baby under one.' }]);
    addCommunityRooms([{ id: 'c-0123456789', name: 'New Dads', desc: 'For men with a baby under one.' }]);
    logic.setState({});
    expect(v().roomTiles.filter((r: { name: string }) => r.name === 'New Dads')).toHaveLength(1);
    addCommunityRooms([{ id: 'fs-x', name: 'Never', desc: 'x' }, { id: 'father', name: 'Dup', desc: 'x' }]); // only c- ids, never a clash
    expect(v().roomTiles.some((r: { name: string }) => r.name === 'Never' || r.name === 'Dup')).toBe(false);
  });
  it('the Resources tab shows this week\'s Fireside, the rules and the pins from the server', async () => {
    const { logic, calls, v } = harness({ start: 'room' });
    logic.setState({ roomId: 'money' });
    v(); v();
    await Promise.resolve();
    expect(calls.filter((c) => c[0] === 'loadRoomAbout')).toEqual([['loadRoomAbout', 'money']]);
    logic.setState({ x_roomAbout: { money: { heldBy: 'Mod_Sizwe', rules: ['Be kind.'], pins: [{ id: 'p1', title: 'Debt counselling explained', url: null, postId: null, byRole: 'expert' }], weekly: { state: 'live', day: 'Sunday', time: '19:00', questions: ['a', 'b', 'c'], startsAt: '' } } } });
    const res = v().roomResources;
    expect(res[0]).toMatchObject({ kind: 'This week', title: 'Weekly Fireside · live now' });
    expect(res.some((r: { kind: string; title: string }) => r.kind === 'Rule' && r.title === 'Be kind.')).toBe(true);
    expect(res.some((r: { kind: string; title: string; by: string }) => r.kind === 'Pinned' && r.title === 'Debt counselling explained' && /expert/i.test(r.by))).toBe(true);
    expect(res.some((r: { title: string }) => /Fathers 4 Justice/.test(r.title))).toBe(false); // never the design's invented helpline row once real data is in
  });
  it('no rules written yet: the house rules show, held by his handle', () => {
    const { logic, v } = harness({ start: 'room' });
    logic.setState({ roomId: 'money', x_roomAbout: { money: { heldBy: null, rules: ['No hate speech.'], pins: [], weekly: null } } });
    const res = v().roomResources;
    expect(res.map((r: { kind: string }) => r.kind)).toEqual(['Rule']);
  });
});

describe('A18 as the design draws it before his switches load (switch-role.spec.ts)', () => {
  it('signed out: true, false, true, true (logic.js roomToggles)', () => {
    const { v } = harness({ start: 'roomSettings', signedIn: false });
    expect(v().roomSettings.map((r: { knobLeft: string }) => r.knobLeft === '23px')).toEqual([true, false, true, true]);
  });
  it('signed in, his switches loaded: the DM switch stays as the design draws it', () => {
    const { logic, v } = harness({ start: 'roomSettings' });
    logic.setState({ roomId: 'money', x_roomPrefs: { money: { notify: false, moodRing: false, showOnProfile: false } } });
    expect(v().roomSettings.map((r: { knobLeft: string }) => r.knobLeft === '23px')).toEqual([false, false, true, false]);
  });
});


describe('safety review of L616: handles that are object keys never crash a render', () => {
  for (const h of ['constructor', '__proto__', 'toString', 'valueOf', 'hasOwnProperty']) {
    it(`a member called ${h}`, () => {
      const { logic, v } = harness({ start: 'member' });
      logic.setState({ memberId: 'u:' + h });
      expect(() => v()).not.toThrow();
      expect(v().member.rooms).toEqual([]);
    });
    it(`an expert called ${h} on A24`, () => {
      const { logic, v } = harness({ start: 'book' });
      logic.setState({ expertId: 'real:' + h });
      expect(() => v()).not.toThrow();
    });
  }
});

describe('L620: A14 header and A18 "Held by" carry real values (for the generator seams requested from session B)', () => {
  it('A14: his handle and the month he joined; never the design\'s RiseTogether, @rise_bro or a province', () => {
    const { logic, v } = harness({ start: 'profile' });
    logic.setState({ x_me: { handle: 'ManA_demo', joinedAt: '2026-11-10T08:00:00Z' } });
    expect(v().profileName).toBe('ManA_demo');
    expect(v().profileMeta).toBe('@ManA_demo · here since November 2026');
    expect(v().profileMeta).not.toMatch(/Gauteng|rise_bro/);
  });
  it('A14 signed out: the design\'s words (the screen carries DEMO DATA)', async () => {
    const { v } = harness({ start: 'profile', signedIn: false });
    const defaults = (await import('../../src/lib/mockup/copy-defaults.json')).default as Record<string, string>;
    // L428 seam contract: undefined shows the design's value. Signed out, wire.js leaves it unset, so the screen shows the default
    expect(v().profileName).toBeUndefined();
    expect(defaults.profileName).toBe('RiseTogether');
  });
  it('A18: the real holder, or plainly none; the design\'s James never stands in for a real room', async () => {
    const { logic, calls, v } = harness({ start: 'roomSettings' });
    logic.setState({ roomId: 'money' });
    v();
    await Promise.resolve();
    expect(calls.filter((c) => c[0] === 'loadRoomAbout')).toEqual([['loadRoomAbout', 'money']]);
    logic.setState({ x_roomAbout: { money: { heldBy: null, rules: ['x'], pins: [], weekly: null } } });
    expect(v().roomHolderName).toBe('No moderator yet');
    expect(v().moderatorTag).toMatch(/house rules/i);
    logic.setState({ x_roomAbout: { money: { heldBy: 'Mod_demo', rules: ['x'], pins: [], weekly: null } } });
    expect(v().roomHolderName).toBe('Mod_demo');
  });
});

describe('L620 (session B review of L428): A18 drops the design holder\'s picture when nobody holds the room', () => {
  it('no holder: an empty picture and the name says so; a holder: his own stock picture', () => {
    const { logic, v } = harness({ start: 'roomSettings' });
    logic.setState({ roomId: 'money', x_roomAbout: { money: { heldBy: null, rules: ['x'], pins: [], weekly: null } } });
    expect(v().roomHolderAvatar).toBe('');
    expect(v().roomHolderName).toBe('No moderator yet');
    logic.setState({ x_roomAbout: { money: { heldBy: 'Mod_demo', rules: ['x'], pins: [], weekly: null } } });
    expect(v().roomHolderAvatar).toMatch(/^\/avatars\/a\d+\.png$/);
  });
});

describe('L625: sticker counts ride on each real feed post (p.stickers, for the redesign session to draw)', () => {
  it('applyFeed carries the server\'s counts; a post with none gets an empty list; demo posts never have it', async () => {
    const { applyFeed } = await import('../../src/lib/mockup-runtime/wire.js');
    (globalThis as { window?: unknown }).window = globalThis;
    try {
      const { logic } = harness({ start: 'home' });
      const base = { handle: 'Lindani_7', roomId: 'father', roomName: 'Fatherhood', body: 'x', createdAt: new Date().toISOString(), mine: false, respectN: 0, solidarityN: 0, myRespect: false, mySolidarity: false, respectBy: [], solidarityBy: [], rallyOpenedAt: null, rallyAsked: 0, myRallyRequest: false };
      applyFeed(logic, [{ ...base, id: 'p1', stickers: [{ label: 'Respect', n: 2 }] }, { ...base, id: 'p2' }], 'Me_1');
      const real = logic.state.posts.filter((p: { real?: boolean }) => p.real);
      expect(real.find((p: { id: string }) => p.id === 'r:p1').stickers).toEqual([{ label: 'Respect', n: 2 }]);
      expect(real.find((p: { id: string }) => p.id === 'r:p2').stickers).toEqual([]);
      expect(logic.state.posts.filter((p: { real?: boolean }) => !p.real).every((p: { stickers?: unknown }) => p.stickers === undefined)).toBe(true);
    } finally { delete (globalThis as { window?: unknown }).window; }
  });
});

describe('L626: A18 for a sensitive room he is not in never shows the design\'s holder', () => {
  it('the server would not say who holds it: no name, no picture, a plain line', () => {
    const { logic, v } = harness({ start: 'roomSettings' });
    logic.setState({ roomId: 'bmj', x_roomAbout: { bmj: { denied: true } } });
    expect(v().roomHolderName).toBe('');
    expect(v().roomHolderAvatar).toBe('');
    expect(v().moderatorTag).toMatch(/members/i);
  });
});

describe('L628: fields for the redesign session\'s MJ-04 rules sheet and N11 weekly Fireside', () => {
  const about = { heldBy: 'Mod_demo', rules: ['Be kind.'], pins: [{ id: 'p', title: 'Sleeping in the day', url: null, postId: null, byRole: 'moderator' }], weekly: { state: 'live', day: 'Sunday', time: '19:00', questions: ['a', 'b', 'c'], startsAt: '' } };
  it('v.rulesSheet shows once after he joins, with who holds it, the rules and the pins; "Got it" closes it', () => {
    const { logic, v } = harness({ start: 'room' });
    logic.setState({ roomId: 'c-5eed0d3e00', x_roomAbout: { 'c-5eed0d3e00': about } });
    expect(v().rulesSheet).toBeUndefined();
    logic.setState({ x_rulesSheetFor: 'c-5eed0d3e00' }); // set by the host when a join succeeds
    const sheet = v().rulesSheet;
    expect(sheet).toMatchObject({ heldBy: 'Mod_demo', rules: ['Be kind.'], pins: [{ title: 'Sleeping in the day' }] });
    sheet.gotIt();
    expect(v().rulesSheet).toBeUndefined();
  });
  it('v.weeklyFireside: the room\'s banner; Join opens the room\'s own thread', () => {
    const { logic, v } = harness({ start: 'room' });
    logic.setState({ roomId: 'c-5eed0d3e00', roomTab: 'resources', x_roomAbout: { 'c-5eed0d3e00': about } });
    const w = v().weeklyFireside;
    expect(w).toMatchObject({ state: 'live', day: 'Sunday', time: '19:00', questions: ['a', 'b', 'c'] });
    w.join();
    expect(logic.state.roomTab).toBe('feed');
  });
  it('no weekly Fireside set: undefined (nothing to draw)', () => {
    const { logic, v } = harness({ start: 'room' });
    logic.setState({ roomId: 'money', x_roomAbout: { money: { ...about, weekly: null } } });
    expect(v().weeklyFireside).toBeUndefined();
  });
});

describe('L632 (A5): the composer feeling is saved as a check-in; Struggling brings the help card first', () => {
  const ready = (h: ReturnType<typeof harness>, feeling: string | null, roomPick: string | null = 'money') =>
    h.logic.setState({ screen: 'composer', text: 'Hard week, majita', roomPick, feeling, visibility: 'Public', reqRally: false });
  it('Struggling, signed in: the check-in is sent as the composer\'s, the help card comes at once, Home counts him checked in', () => {
    const h = harness({ start: 'composer' });
    ready(h, 'heavy');
    h.calls.length = 0;
    h.v().share();
    expect(h.calls).toContainEqual(['saveCheckin', 'heavy', 'composer']);
    expect(h.logic.state.screen).toBe('help');
    expect(h.logic.state.checkedIn).toBe(true);
    expect(h.logic.state.moodId).toBe('heavy');
  });
  it('Okay: a check-in, no help card', () => {
    const h = harness({ start: 'composer' });
    ready(h, 'okay');
    h.calls.length = 0;
    h.v().share();
    expect(h.calls).toContainEqual(['saveCheckin', 'okay', 'composer']);
    expect(h.logic.state.screen).toBe('home');
    expect(h.logic.state.checkedIn).toBe(true);
    expect(h.logic.state.moodId).toBe('okay');
  });
  it('no feeling picked: no check-in', () => {
    const h = harness({ start: 'composer' });
    ready(h, null);
    h.calls.length = 0;
    h.v().share();
    expect(h.calls.filter((c) => c[0] === 'saveCheckin')).toEqual([]);
  });
  it('signed out and Struggling: the help card still comes first; nothing is saved', () => {
    const h = harness({ start: 'composer', signedIn: false });
    ready(h, 'heavy');
    h.calls.length = 0;
    h.v().share();
    expect(h.calls.filter((c) => c[0] === 'saveCheckin')).toEqual([]);
    expect(h.calls).toContainEqual(['checkinNotSent']);
    expect(h.logic.state.screen).toBe('help');
    expect(h.logic.state.checkedIn).not.toBe(true);
  });
  it('the design will not share (no room picked): no check-in, no help card', () => {
    const h = harness({ start: 'composer' });
    ready(h, 'heavy', null);
    h.calls.length = 0;
    h.v().share();
    expect(h.calls.filter((c) => c[0] === 'saveCheckin')).toEqual([]);
    expect(h.logic.state.screen).toBe('composer');
  });
  it('session not yet known at Share (L633/L637): the check-in waits, and Home counts him checked in only once it is handed over', () => {
    const calls: [string, ...unknown[]][] = [];
    let known = false, signed = false; const waiting: (() => void)[] = [];
    const host = new Proxy({}, { get: (_t, k: string) => {
      if (k === 'signedIn') return () => signed;
      if (k === 'whenSessionKnown') return (fn: () => void) => { if (known) fn(); else waiting.push(fn); };
      if (k === 'hintedOffline') return () => false;
      return (...a: unknown[]) => { calls.push([k, ...a]); };
    } });
    const logic = wire(new Component({ startScreen: 'composer', startOverlay: '', boardMode: true, dmUnlocked: true, rallyTiming: 'tiered' }), host as never);
    logic.setState({ screen: 'composer', text: 'Hard week, majita', roomPick: 'money', feeling: 'heavy', visibility: 'Public', reqRally: false });
    logic.renderVals().share();
    expect(logic.state.screen).toBe('help'); // help first, never waits on the session
    expect(calls.filter((c) => c[0] === 'saveCheckin')).toEqual([]);
    expect(logic.state.checkedIn).not.toBe(true);
    known = true; signed = true; waiting.splice(0).forEach((f) => f());
    expect(calls.filter((c) => c[0] === 'saveCheckin')).toEqual([['saveCheckin', 'heavy', 'composer']]);
    expect(logic.state.checkedIn).toBe(true);
  });
  const hostWith = (saveAnswer: unknown) => {
    const calls: [string, ...unknown[]][] = [];
    const host = new Proxy({}, { get: (_t, k: string) => {
      if (k === 'signedIn') return () => true;
      if (k === 'whenSessionKnown') return (fn: () => void) => fn();
      if (k === 'hintedOffline') return () => false;
      if (k === 'saveCheckin') return (...x: unknown[]) => { calls.push(['saveCheckin', ...x]); return Promise.resolve(saveAnswer); };
      return (...x: unknown[]) => { calls.push([k, ...x]); };
    } });
    const logic = wire(new Component({ startScreen: 'composer', startOverlay: '', boardMode: true, dmUnlocked: true, rallyTiming: 'tiered' }), host as never);
    logic.setState({ screen: 'composer', text: 'Hard week, majita', roomPick: 'money', feeling: 'heavy', visibility: 'Public', reqRally: false });
    return { logic, calls, before: { checkedIn: logic.state.checkedIn, moodId: logic.state.moodId } };
  };
  it('feelings switch off (server says consent_required): help still first, Home is put back, and he is told plainly (L634)', async () => {
    const { logic, calls, before } = hostWith({ ok: false, reason: 'consent_required' });
    expect(before.checkedIn).not.toBe(true); // a fresh day: not checked in yet
    logic.renderVals().share();
    expect(logic.state.screen).toBe('help');
    await new Promise((r) => setTimeout(r, 0));
    expect(calls).toContainEqual(['checkinRefused', 'consent_required']);
    expect(logic.state.checkedIn).toBe(before.checkedIn);
    expect(logic.state.moodId).toBe(before.moodId);
  });
  for (const [answer, refused] of [
    [{ ok: false, reason: 'signed_out' }, ['checkinRefused', 'signed_out']],
    [{ ok: false }, ['checkinRefused', '']],
    [{ ok: false, reason: 'not_saved_on_phone' }, null]
  ] as const) {
    it(`L637: ${JSON.stringify(answer)}: Home is put back, never left saying "checked in" for nothing`, async () => {
      const { logic, calls, before } = hostWith(answer);
      logic.renderVals().share();
      expect(logic.state.screen).toBe('help'); // help first either way
      await new Promise((r) => setTimeout(r, 0));
      expect(logic.state.checkedIn).toBe(before.checkedIn);
      if (refused) expect(calls).toContainEqual(refused);
      else expect(calls.filter((c) => c[0] === 'checkinRefused')).toEqual([]); // the host already said "not saved"
    });
  }
  it('L637: a refusal never undoes a later share: Home keeps the newer feeling', async () => {
    const { logic } = hostWith({ ok: false, reason: 'signed_out' });
    logic.renderVals().share();
    logic.setState({ checkedIn: true, moodId: 'good' }); // a later, saved check-in landed first
    await new Promise((r) => setTimeout(r, 0));
    expect(logic.state.moodId).toBe('good');
    expect(logic.state.checkedIn).toBe(true);
  });
  it('saved (ok): Home counts him checked in, no refusal line (L634)', async () => {
    const { logic, calls } = hostWith({ ok: true });
    logic.renderVals().share();
    await new Promise((r) => setTimeout(r, 0));
    expect(calls.filter((c) => c[0] === 'checkinRefused')).toEqual([]);
    expect(logic.state.checkedIn).toBe(true);
  });
  it('the feeling never travels with the post: savePost gets only room, text, rally and visibility (L634)', () => {
    const { logic, calls } = hostWith({ ok: true });
    logic.renderVals().share();
    const post = calls.find((c) => c[0] === 'savePost');
    expect(post).toBeDefined();
    expect(JSON.stringify(post)).not.toMatch(/heavy|feeling|mood/);
    expect(Object.keys(post![1] as object).sort()).toEqual(['body', 'rally', 'roomId', 'visibility']);
  });
  it('empty text with a feeling: the design will not share, so no check-in and no help card', () => {
    const h = harness({ start: 'composer' });
    ready(h, 'heavy');
    h.logic.setState({ text: '' });
    h.calls.length = 0;
    h.v().share();
    expect(h.calls.filter((c) => c[0] === 'saveCheckin')).toEqual([]);
    expect(h.logic.state.screen).not.toBe('help');
  });
  it('the config switch off (composerFeelingIsCheckin false): the feeling is not a check-in, but Struggling still brings the help card (L633)', () => {
    const cfg = triageCfg as { composerFeelingIsCheckin: boolean };
    const was = cfg.composerFeelingIsCheckin;
    cfg.composerFeelingIsCheckin = false;
    try {
      const h = harness({ start: 'composer' });
      ready(h, 'heavy');
      h.calls.length = 0;
      h.v().share();
      expect(h.calls.filter((c) => c[0] === 'saveCheckin')).toEqual([]);
      expect(h.logic.state.screen).toBe('help');
      expect(h.logic.state.checkedIn).not.toBe(true);
    } finally { cfg.composerFeelingIsCheckin = was; }
  });
});
