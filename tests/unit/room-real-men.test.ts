// F10: signed in, a room shows what men really said in it. The design's sample men (Lebo_Dad and the others) stood among real men before.
import { describe, it, expect } from 'vitest';
import { Component } from '../../src/lib/mockup/logic.js';
import { wire } from '../../src/lib/mockup-runtime/wire.js';

function open(signedIn: boolean, state: Record<string, unknown>) {
  const calls: unknown[][] = [];
  const host = new Proxy({}, { get: (_t, k: string) => (k === 'signedIn' ? () => signedIn : (...a: unknown[]) => { calls.push([k, ...a]); }) });
  const logic = wire(new Component({ startScreen: 'room', startOverlay: '', boardMode: true, dmUnlocked: true, rallyTiming: 'tiered' }), host as never);
  logic.setState(state);
  return { calls, v: logic.renderVals() as Record<string, never> & { room: { name: string; avs: unknown[]; msgs: { name: string }[] }; roomMembers: { name: string }[]; roomNote: string; roomRetry?: () => void; roomClosed?: boolean } };
}
const said = (handle: string, mine = false) => ({ id: handle, handle, mine, body: 'x' });

describe('a room, signed in', () => {
  it('only real men: messages oldest first, members by who spoke last, each once', () => {
    const { v } = open(true, { roomId: 'father', x_roomPosts: { father: [said('A_1'), said('B_2'), said('Me', true), said('A_1')] } });
    expect(v.room.msgs.map((m) => m.name)).toEqual(['A_1', 'B_2', 'You', 'A_1']);
    expect(v.roomMembers.map((m) => m.name)).toEqual(['A_1', 'You', 'B_2']);
    expect(v.room.avs).toHaveLength(3);
    expect(v.roomNote).toBe('');
  });
  it('loading, empty, members only and failed each say so, with no sample men', () => {
    for (const [state, words] of [[{}, /Getting/], [{ x_roomPosts: { father: [] } }, /Nobody has written/], [{ x_roomPosts: { father: 'failed' } }, /Couldn't get/], [{ roomId: 'bmj', x_roomPosts: { bmj: [] } }, /Join to read/]] as const) {
      const { v } = open(true, { roomId: 'father', ...state });
      expect(v.roomNote).toMatch(words);
      expect([v.room.msgs, v.roomMembers, v.room.avs]).toEqual([[], [], []]);
    }
    const { v, calls } = open(true, { roomId: 'father', x_roomPosts: { father: 'failed' } });
    v.roomRetry!();
    expect(calls).toContainEqual(['openRoom', 'father']);
  });
  it('a link to a room his list does not have is never shown as another room, and has no message box', () => {
    for (const [x_rooms, words] of [[undefined, /Getting/], ['failed', /Couldn't get/], ['ok', /not here any more/]] as const) {
      const { v } = open(true, { roomId: 'c-00000000aa', x_rooms });
      expect(v.room).toMatchObject({ name: 'Fireside', msgs: [] });
      expect(v.roomClosed).toBe(true);
      expect(v.roomNote).toMatch(words);
    }
  });
});
it('a visitor still sees the labelled sample room', () => {
  const { v } = open(false, { roomId: 'father' });
  expect(v.room.msgs.length).toBeGreaterThan(0);
  expect(v.roomNote).toBeUndefined();
});
