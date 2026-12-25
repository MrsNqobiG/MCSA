// L710 — CI recovery-feed.spec.ts:107 (all browsers, timeout): in a members-only room he has not joined, /about answers
// 404 bad_room and the host stores { denied: true } (L626). The Resources block then did `ab.rules.map` on undefined, so
// EVERY render of the room threw: the message box and Send never reached their handlers and nothing was sent.
import { describe, it, expect } from 'vitest';
import { Component } from '../../src/lib/mockup/logic.js';
import { wire } from '../../src/lib/mockup-runtime/wire.js';

function harness() {
  const calls: unknown[][] = [];
  const host = new Proxy({}, {
    get: (_t, k: string) => {
      if (k === 'signedIn') return () => true;
      if (k === 'whenSessionKnown') return (fn: () => void) => fn();
      if (k === 'hintedOffline') return () => false;
      return (...a: unknown[]) => { calls.push([k, ...a]); };
    }
  });
  const logic = wire(new Component({ startScreen: 'room', startOverlay: '', boardMode: true, dmUnlocked: true, rallyTiming: 'tiered' }), host as never);
  return { logic, calls, v: () => logic.renderVals() };
}

describe('a room whose About was refused (members-only, not joined)', () => {
  it('renders, and never shows the design\'s sample resources', () => {
    const { logic, v } = harness();
    logic.setState({ roomId: 'bmj', x_roomAbout: { bmj: { denied: true } } });
    expect(() => v()).not.toThrow();
    expect(v().roomResources).toEqual([{ kind: 'Rules', title: 'For the men in this Fireside', by: 'Join to see its rules and pins' }]);
  });
  it('his message is sent: the box and Send still work', () => {
    const { logic, calls, v } = harness();
    logic.setState({ roomId: 'bmj', x_roomAbout: { bmj: { denied: true } } });
    v().onRoomText({ target: { value: 'hello mfethu' } });
    v().sendRoomMsg();
    expect(calls.find((c) => c[0] === 'savePost')?.slice(0, 2)).toEqual(['savePost', { roomId: 'bmj', body: 'hello mfethu' }]);
  });
});
