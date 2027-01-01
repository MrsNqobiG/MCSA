// Session C (L601 onwards): the design's screens driven through wire.js with a fake host — what each control really does.
import { describe, it, expect } from 'vitest';
import { Component, PEOPLE } from '../../src/lib/mockup/logic.js';
import askExpert from '../../config/ask-expert.v0.json';
import { wire } from '../../src/lib/mockup-runtime/wire.js';

type Call = [string, ...unknown[]];
export function harness(o: { signedIn?: boolean; start?: string; react?: () => Promise<unknown> } = {}) {
  const calls: Call[] = [];
  const rec = (name: string) => (...a: unknown[]) => { calls.push([name, ...a]); };
  const host: Record<string, unknown> = new Proxy({}, {
    get: (_t, k: string) => {
      if (k === 'signedIn') return () => o.signedIn ?? true;
      if (k === 'whenSessionKnown') return (fn: () => void) => fn();
      if (k === 'hintedOffline') return () => false;
      if (k === 'react' && o.react) return o.react;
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
        { id: 'r:2', real: true, who: 'u:Lindani_7', room: 'Better Man Journey', roomId: 'bmj', time: '1h', text: 'Hidden words', respectN: 0, solN: 0, respectAvs: [], solAvs: [] },
        { id: 'r:3', real: true, who: 'u:Lindani_7', room: 'Mental Health', roomId: 'mind', time: '1h', text: 'Not on his profile', respectN: 0, solN: 0, respectAvs: [], solAvs: [] }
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
    expect(calls).toEqual([['openDm', 'Lindani_7']]);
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

describe('U11 A15: Block is real, Give Respect says where respect lives, the rooms say their state', () => {
  it('Block waits for the server, then blocks or unblocks by handle with the label from its answer', () => {
    const { logic, calls, v } = harness({ start: 'member' });
    logic.setState({ memberId: 'u:Lindani_7', x_member: { Lindani_7: { state: 'loading' } } });
    expect(v().member.blockReady).toBe(false);
    calls.length = 0;
    v().member.block();
    expect(calls.filter((c) => c[0] === 'blockDm')).toEqual([]); // nothing guessed while loading
    logic.setState({ x_member: { Lindani_7: { state: 'ok', blocked: false } } });
    expect(v().member.blockLabel).toBe('Block');
    v().member.block();
    expect(calls.filter((c) => c[0] === 'blockDm')).toEqual([['blockDm', 'Lindani_7', true]]);
    logic.setState({ x_member: { Lindani_7: { state: 'ok', blocked: true, said: 'Blocked.' } } });
    expect(v().member.blockLabel).toBe('Unblock');
    expect(v().member.said).toBe('Blocked.');
    calls.length = 0;
    v().member.block();
    expect(calls.filter((c) => c[0] === 'blockDm')).toEqual([['blockDm', 'Lindani_7', false]]);
    // review U11: while a block travels, a second tap sends nothing
    logic.setState({ x_member: { Lindani_7: { state: 'ok', blocked: false, busy: true } } });
    expect(v().member.blockReady).toBe(false);
    calls.length = 0;
    v().member.block();
    expect(calls).toEqual([]);
  });
  it('the rooms say loading, failed (with Try again), not available, or none shown — never a blank', () => {
    const { logic, calls, v } = harness({ start: 'member' });
    logic.setState({ memberId: 'u:Lindani_7', x_member: { Lindani_7: { state: 'loading' } } });
    expect(v().member.roomsNote).toMatch(/Getting/);
    logic.setState({ x_member: { Lindani_7: { state: 'error' } } });
    expect(v().member.roomsNote).toMatch(/Couldn't load/);
    calls.length = 0;
    v().member.retry();
    expect(calls).toEqual([['loadMember', 'Lindani_7']]);
    logic.setState({ x_member: { Lindani_7: { state: 'gone' } } });
    expect(v().member.roomsNote).toMatch(/isn't available/);
    expect(v().member.retry).toBeNull();
    logic.setState({ x_member: { Lindani_7: { state: 'ok', blocked: false } }, x_memberRooms: { Lindani_7: [] } });
    expect(v().member.roomsNote).toMatch(/no rooms/);
    logic.setState({ x_memberRooms: { Lindani_7: ['money'] } });
    expect(v().member.roomsNote).toBe('');
  });
  it('signed out: the rooms ask him to sign in and Block asks him to sign in', () => {
    const { logic, calls, v } = harness({ start: 'member', signedIn: false });
    logic.setState({ memberId: 'u:Lindani_7' });
    expect(v().member.roomsNote).toMatch(/Sign in/);
    calls.length = 0;
    v().member.block();
    expect(calls.map((c) => c[0])).toEqual(['needSignIn']);
  });
  it('Give Respect and a demo person\'s Block say what is true; nothing is sent', () => {
    const { calls, v } = harness({ start: 'member' });
    calls.length = 0;
    v().member.respect();
    v().member.block();
    expect(calls.map((c) => c[0])).toEqual(['info', 'info']);
    expect(String(calls[0][1])).toMatch(/under one of his posts/);
    expect(String(calls[1][1])).toMatch(/demo person/);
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
      expect(calls).toContainEqual(['savePost', { roomId: 'money', body: 'Hard week, majita', rally: false, visibility: sent }, expect.any(Number)]);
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
    expect(calls).toContainEqual(['savePost', { roomId: 'father', body: 'x', rally: false, visibility: 'public' }, expect.any(Number)]);
    expect(logic.state.visibility).toBe('Public');
  });
});

describe('A24 Book a session: real days and times for a real expert', () => {
  const avail = { days: [
    { dow: 'Wed', d: '11', date: '2026-11-11', times: ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'].map((time, i) => ({ time, at: `2026-11-11T${time}:00+02:00`, off: i < 2 })) },
    { dow: 'Thu', d: '12', date: '2026-11-12', times: ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'].map((time, i) => ({ time, at: `2026-11-12T${time}:00+02:00`, off: i === 3 })) }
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
    v().bookDays[1].pick();
    expect(v().bookTimes.filter((t: { off: boolean }) => t.off).map((t: { label: string }) => t.label)).toEqual(['14:00']);
  });
  it('an off time cannot be picked; Confirm sends the day and time the screen showed', () => {
    const { logic, calls, v } = harness({ start: 'book' });
    logic.setState({ expertId: 'real:Counsel_Z', x_avail: { Counsel_Z: avail } });
    v().bookDays[1].pick();
    v().bookTimes[3].pick();
    expect(v().bookLabel).toBe('Pick a time');
    v().bookTimes[4].pick();
    calls.length = 0;
    v().confirmBooking();
    expect(calls).toEqual([['requestBooking', { expertHandle: 'Counsel_Z', mode: 'Call', day: 'Thu 12', time: '16:00', at: '2026-11-12T16:00:00+02:00' }]]);
  });
  const on = (xs: { border: string }[]) => xs.filter((x) => x.border === 'var(--t-text)');
  it('L967: until his calendar is there, no day or time is offered and nothing can be sent; each state says so', () => {
    const { logic, calls, v } = harness({ start: 'book' });
    logic.setState({ expertId: 'real:Counsel_Z', bookDay: 3, bookTime: 1 }); // a time picked on a sample professional before
    for (const [state, says, label] of [[undefined, /Getting the days/, undefined], ['loading', /Getting the days/, undefined], ['error', /couldn't get/, 'Try again'], ['gone', /isn't taking bookings/, undefined], ['signin', /Sign in to see/, 'Sign in']] as const) {
      logic.setState({ x_avail: state ? { Counsel_Z: { state } } : {} });
      expect(v().bookDays).toEqual([]);
      expect(v().bookTimes).toEqual([]);
      expect(v().bookWait.text).toMatch(says);
      expect(v().bookWait.label).toBe(label);
      calls.length = 0;
      v().confirmBooking();
      expect(calls).toEqual([]);
    }
    logic.setState({ x_avail: { Counsel_Z: { state: 'error' } } });
    v().bookWait.go();
    expect(calls).toEqual([['loadAvailability', 'Counsel_Z']]);
  });
  it('L967: a later calendar never moves his choice: kept by its date, or cleared and said', () => {
    const { logic, calls, v } = harness({ start: 'book' });
    logic.setState({ expertId: 'real:Counsel_Z', x_avail: { Counsel_Z: avail } });
    v().bookDays[1].pick(); v().bookTimes[4].pick();
    logic.setState({ x_avail: { Counsel_Z: { days: [avail.days[1], { ...avail.days[0], dow: 'Fri', d: '13', date: '2026-11-13', times: avail.days[0].times.map((t) => ({ ...t, at: t.at.replace('-11T', '-13T') })) }] } } });
    expect(on(v().bookDays).map((d: any) => d.d)).toEqual(['12']); // first in the row now, still his day
    calls.length = 0;
    v().confirmBooking();
    expect(calls[0]).toEqual(['requestBooking', { expertHandle: 'Counsel_Z', mode: 'Call', day: 'Thu 12', time: '16:00', at: '2026-11-12T16:00:00+02:00' }]);
    calls.length = 0;
    logic.setState({ x_avail: { Counsel_Z: { days: [avail.days[0]] } } }); // his day is gone
    expect(v().bookNote).toMatch(/isn't open any more/);
    expect(v().bookLabel).toBe('Pick a time');
    v().confirmBooking();
    expect(calls).toEqual([]);
    logic.setState({ expertId: 'real:Other_1', x_avail: { Other_1: avail } }); // another professional starts clean
    expect(v().bookNote).toBeUndefined();
    expect(v().bookLabel).toBe('Pick a time');
  });
  it('L968: while a request is on its way the button says so, and a second press sends nothing', () => {
    const { logic, calls, v } = harness({ start: 'book' });
    logic.setState({ expertId: 'real:Counsel_Z', x_avail: { Counsel_Z: avail } });
    v().bookDays[1].pick(); v().bookTimes[4].pick();
    logic.setState({ x_booking: true });
    calls.length = 0;
    expect(v().bookLabel).toBe('Asking…');
    v().confirmBooking();
    expect(calls).toEqual([]);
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

describe('F4: counts belong to the man who wrote the post', () => {
  it('hidden from this reader: no number, no faces, on the feed and on the rally line; his own post says You', async () => {
    const { applyFeed } = await import('../../src/lib/mockup-runtime/wire.js');
    (globalThis as { window?: unknown }).window = globalThis;
    try {
      const { logic, v } = harness({ start: 'home' });
      const base = { handle: 'Lindani_7', roomId: 'father', roomName: 'Fatherhood', body: 'x', createdAt: new Date().toISOString(), mine: false, respectN: null, solidarityN: null, myRespect: true, mySolidarity: false, respectBy: [], solidarityBy: [], rallyOpenedAt: new Date().toISOString(), rallyAsked: 0, myRallyRequest: false, stickers: [{ label: 'Light', n: null }] };
      applyFeed(logic, [{ ...base, id: 'p1' }, { ...base, id: 'p2', mine: true, respectN: 2, solidarityN: 0, myRespect: false }], 'Me_1');
      type Card = { id: string; name: string; respectN: number | null; solN: number | null; respectAvs: unknown[]; rallyAvs: unknown[]; rallyLabel: string; stickers: unknown };
      const [his, own] = ['r:p1', 'r:p2'].map((id) => (v().posts as Card[]).find((p) => p.id === id)!);
      expect(his).toMatchObject({ name: 'Lindani_7', respectN: null, solN: null, respectAvs: [], rallyAvs: [], rallyLabel: 'Majita have his back', stickers: [{ label: 'Light', n: null }] });
      expect(own).toMatchObject({ name: 'You', respectN: 2, solN: 0 });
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
  it('v.rulesSheet is offered after he joins', () => {
    const { logic, v } = harness({ start: 'room' });
    logic.setState({ roomId: 'c-5eed0d3e00', x_roomAbout: { 'c-5eed0d3e00': about } });
    expect(v().rulesSheet).toBeUndefined();
    logic.setState({ x_rulesSheetFor: 'c-5eed0d3e00' }); // set by the host when a join succeeds
    expect(v()).toMatchObject({ rulesSheet: true, roomLinks: 'c-5eed0d3e00' });
  });
  it('v.weeklyFireside: the room links to it', () => {
    const { logic, v } = harness({ start: 'room' });
    logic.setState({ roomId: 'c-5eed0d3e00', roomTab: 'resources', x_roomAbout: { 'c-5eed0d3e00': about } });
    expect(v().weeklyFireside).toEqual({ state: 'live' });
  });
  it('no weekly Fireside set: undefined (nothing to draw)', () => {
    const { logic, v } = harness({ start: 'room' });
    logic.setState({ roomId: 'money', x_roomAbout: { money: { ...about, weekly: null } } });
    expect(v().weeklyFireside).toBeUndefined();
  });
});

// L705 (class A, 23 Nov): the A2 continue button's inactive flag v.popiaOk is derived in wire.js (the override layer),
// not the generated logic.js — a behavioural check that it is false until all three consent boxes are ticked, so the
// button is never falsely active. RED: it was undefined (CTA permanently aria-disabled) after the generated logic.js was
// regenerated and wiped an earlier edit (wl-cdiag-detail.log).
describe('A2 (POPIA) continue gate: v.popiaOk tracks the three consent boxes (override layer)', () => {
  // all 8 tick combinations, DB-free: popiaOk is true ONLY when all three are ticked (not just one), and the generated
  // click gate popiaContinue() navigates off A2 only then. This fails a box-0-only (or any single-box) regression.
  it('popiaOk === (all three ticked), and the click gate navigates off A2 only then — all 8 states', () => {
    for (let mask = 0; mask < 8; mask++) {
      const { logic, v } = harness({ start: 'popia', signedIn: false });
      for (let i = 0; i < 3; i++) if (mask & (1 << i)) v().popiaChecks[i].toggle();
      const allThree = mask === 7;
      expect(v().popiaOk, `mask ${mask}: popiaOk`).toBe(allThree);
      v().popiaContinue();
      expect(logic.state.screen, `mask ${mask}: the click gate`).toBe(allThree ? 'consent' : 'popia');
    }
  });
});

// L709 (s11(2)(b)): the S2 feelings special-information consent surfaces the server state (known only when signed in),
// its wording version and `at`, the A2 sentence (bound, never retyped), and handlers that open the host's panels.
describe('S2 feelings consent (L709): state surfaces; signed out shows nothing', () => {
  it('signed out: not known, so the card renders no state', () => {
    const { v } = harness({ start: 'privacy', signedIn: false });
    expect(v().feelingsConsent.known).toBe(false);
    expect(v().feelingsConsent.granted).toBeNull();
  });
  it('signed in with his record: granted + wording version + at surface; the A2 sentence is bound, not retyped', () => {
    const { logic, v, calls } = harness({ start: 'privacy', signedIn: true });
    logic.setState({ x_feelings: { granted: true, wordingVersion: '0123456789abcdef', at: '2026-11-23T10:00:00.000Z' } });
    const fc = v().feelingsConsent;
    expect(fc.known).toBe(true);
    expect(fc.granted).toBe(true);
    expect(fc.version).toBe('0123456789abcdef');
    expect(fc.at).toBe('2026-11-23T10:00:00.000Z');
    expect(v().feelingsSentence).toBe(v().popiaChecks[2].label); // the exact A2 wording the version hashes
    fc.withdraw();
    expect(calls.some((c) => c[0] === 'askWithdrawFeelings')).toBe(true);
    // withdrawn state flips the card to the give-again path
    logic.setState({ x_feelings: { granted: false, wordingVersion: '0123456789abcdef', at: '2026-11-23T11:00:00.000Z' } });
    expect(v().feelingsConsent.granted).toBe(false);
    v().feelingsConsent.grant();
    expect(calls.some((c) => c[0] === 'askGrantFeelings')).toBe(true);
  });
});

describe('F25: his Home holds only what men wrote', () => {
  const share = (h: ReturnType<typeof harness>) => { h.logic.setState({ text: 'Fixed the gate', roomPick: 'father' }); h.v().share(); };
  it('signed in: no sample post, mood, progress or face, before anything has loaded', () => {
    const { v } = harness();
    expect(v().posts).toEqual([]);
    expect(v().feed).toBe('waiting');
    expect(v().mood.label).toBe('');
    expect(v().learnNext.marks).toEqual([]);
    expect([...v().roomTiles, ...v().roomPicks].flatMap((r: { avs: string[] }) => r.avs)).toEqual([]);
  });
  it('his shared post is his, still sending, with no rally or actions of the sample', () => {
    const h = harness(); share(h);
    expect(h.v().posts).toMatchObject([{ name: 'You', pending: true, rally: false, canRequest: false }]);
  });
  it('a visitor sees the sample; what he tries there is not on his Home after he joins', () => {
    let signedIn = false;
    const o = { get signedIn() { return signedIn; } };
    const h = harness(o);
    expect(h.v().posts.length).toBeGreaterThan(2);
    share(h);
    expect(h.calls.map((c) => c[0])).not.toContain('savePost');
    signedIn = true;
    expect(h.v().posts).toEqual([]);
  });
});

describe('E1: psychiatrists can sign up as professionals', () => {
  it('the choice is there once, can be picked, and only one is picked at a time', () => {
    const { v } = harness({ start: 'pro1' });
    const picked = () => v().professions.filter((p: { border: string }) => p.border === 'var(--t-text)').map((p: { label: string }) => p.label);
    const labels = v().professions.map((p: { label: string }) => p.label);
    expect(labels.filter((l: string) => l === 'Psychiatrist')).toHaveLength(1);
    expect(labels).toHaveLength(7);
    for (const l of ['Psychiatrist', 'GP', 'Psychiatrist']) { v().professions.find((p: { label: string }) => p.label === l).pick(); expect(picked()).toEqual([l]); }
  });
  it('every kind a man can ask (config/ask-expert.v0.json) is on the sign-up list', () => {
    const labels = harness({ start: 'pro1' }).v().professions.map((p: { label: string }) => p.label);
    for (const kind of Object.keys(askExpert.types)) expect(labels).toContain(kind);
  });
});

describe('L1700: what opening MCSA again would lose', () => {
  it.each([
    ['nothing', {}, ''],
    ['the unfinished post: the phone keeps it (keepDraft says if it could not)', { text: 'half' }, ''],
    ['a room', { x_roomText: { money: 'half' } }, 'in a room'],
    ['a room line that did not go', { x_roomPosts: { money: [{ body: 'x', failed: { body: 'x' } }] } }, 'in a room'],
    ['a rally', { x_rallyText: { r1: 'half' } }, 'in a rally'],
    ['the rally he was just in', { comment: 'half' }, 'in a rally'],
    ['a message', { dmText: 'half' }, 'in a message'],
    ['only spaces', { comment: '  ' }, ''],
    ['a registration number not saved yet', { pro: { profession: null, years: null, reg: 'X1', langs: [] } }, 'on the form for professionals'],
    ['one that is saved', { pro: { profession: null, years: null, reg: 'X1', langs: [] }, x_regSaved: 'X1' }, ''],
    ['one he has changed since', { pro: { profession: null, years: null, reg: 'X2', langs: [] }, x_regSaved: 'X1' }, 'on the form for professionals']
  ])('%s', (_, state, where) => {
    const { logic, v } = harness();
    logic.setState(state);
    expect(v().unsentIn).toBe(where);
  });
  it('a question he has not answered counts only while it can still be asked, and a request sent any other way ends it', () => {
    const { logic, v } = harness();
    logic.setState({ consents: [true, false, true, false] });
    v().crisisNotSafe();
    expect(v().personWaits()).toBe('question');
    logic.setState({ consents: [true, true, true, false] });
    expect(v().personWaits(), 'his switch is on: the question is gone').toBe('');
    v().crisisNotSafe();
    expect(logic.state.x_askNow).toBe('');
  });
});

describe('L834: a reaction refused because his deletion is planned comes off Home again', () => {
  const seen = async (answer: unknown) => {
    const { logic, v } = harness({ react: () => Promise.resolve(answer) });
    logic.setState({ posts: [...logic.state.posts, { id: 'r:p1', real: true, who: 'thabo', room: 'Fatherhood', roomId: 'father', time: 'now', text: 'words', respectN: 2, solN: 0, respectAvs: [], solAvs: [] }], reacted: {} });
    const card = () => v().posts.find((p: { id: string }) => p.id === 'r:p1');
    const out: number[] = [];
    card().respect(); card().solidarity();
    out.push(card().respectN, card().solN);
    await new Promise((ok) => setTimeout(ok));
    return [...out, card().respectN, card().solN];
  };
  it('refused: shown for a moment, then gone; taken: it stays', async () => {
    expect(await seen({ ok: false, reason: 'leaving' })).toEqual([3, 1, 2, 0]);
    expect(await seen({ ok: true })).toEqual([3, 1, 3, 1]);
  });
});
