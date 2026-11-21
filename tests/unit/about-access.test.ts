// L631 (advisor review of L629): /about walls a room to members only when it is sensitive, or when its tier is KNOWN and
// not open. Design rooms get their database row lazily (on the first post or join), so an unknown tier must never wall an
// open room: that made GET /api/rooms/money/about a 404 on a fresh database.
import { describe, it, expect } from 'vitest';
import { membersOnly } from '../../src/lib/server/room-access';

describe('who may read a room\'s rules, pins and weekly Fireside', () => {
  it('an open design room with no row yet: anyone signed in', () => expect(membersOnly({ sensitive: false }, undefined)).toBe(false));
  it('an open room: anyone signed in', () => expect(membersOnly({ sensitive: false }, 'open')).toBe(false));
  it('a sensitive room: members only, whatever the row says', () => {
    expect(membersOnly({ sensitive: true }, undefined)).toBe(true);
    expect(membersOnly({ sensitive: true }, 'open')).toBe(true);
  });
  it('a known non-open tier: members only, even if the config says not sensitive', () => {
    expect(membersOnly({ sensitive: false }, 'private')).toBe(true);
    expect(membersOnly({ sensitive: false }, 'sensitive')).toBe(true);
  });
});
