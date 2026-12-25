// A16 "men who blocked you never appear": the client-side list filter holds for every visibility (public, room,
// trusted) in feeds, rooms and search, in both directions. The server's own rule (post-access.ts) is the authority.
import { describe, it, expect } from 'vitest';
import {
  filterBlockedItems,
  isBlockedBetween,
  type AuthoredItem,
  type BlockPair
} from '../../src/lib/block-filter.js';

const BLOCKS: BlockPair[] = [
  // Author 'blocker-a' blocked viewer 'me' ("men who blocked you")
  { blockerId: 'blocker-a', blockedId: 'me' },
  // Viewer 'me' blocked author 'blocked-b'
  { blockerId: 'me', blockedId: 'blocked-b' }
];

const ITEMS: AuthoredItem[] = [
  { id: 'p-pub-a', authorId: 'blocker-a', visibility: 'public', surface: 'feed' },
  { id: 'p-room-a', authorId: 'blocker-a', visibility: 'room', surface: 'room' },
  { id: 'p-trust-a', authorId: 'blocker-a', visibility: 'trusted', surface: 'feed' },
  { id: 'p-search-a', accountId: 'blocker-a', visibility: 'public', surface: 'search' },
  { id: 'p-pub-b', authorId: 'blocked-b', visibility: 'public', surface: 'feed' },
  { id: 'p-room-b', authorId: 'blocked-b', visibility: 'room', surface: 'room' },
  { id: 'p-ok-pub', authorId: 'brother-c', visibility: 'public', surface: 'feed' },
  { id: 'p-ok-room', authorId: 'brother-c', visibility: 'room', surface: 'room' },
  { id: 'p-ok-trust', authorId: 'brother-c', visibility: 'trusted', surface: 'feed' },
  { id: 'p-own', authorId: 'me', visibility: 'public', surface: 'feed' }
];

describe('A16 block-everywhere rule (dm_blocks across every visibility, feed, rooms, and search)', () => {
  it('detects blocks in both directions and never blocks a viewer from their own posts', () => {
    expect(isBlockedBetween('me', 'blocker-a', BLOCKS)).toBe(true);
    expect(isBlockedBetween('me', 'blocked-b', BLOCKS)).toBe(true);
    expect(isBlockedBetween('me', 'brother-c', BLOCKS)).toBe(false);
    expect(isBlockedBetween('me', 'me', BLOCKS)).toBe(false);
  });

  it('hides posts by blocked authors across public, room, trusted, feed, room, and search items', () => {
    const visible = filterBlockedItems(ITEMS, 'me', BLOCKS);
    expect(visible.map((i) => i.id)).toEqual(['p-ok-pub', 'p-ok-room', 'p-ok-trust', 'p-own']);
  });

  it('hides viewer posts from the man who blocked them as well (symmetric isolation)', () => {
    const seenByBlocker = filterBlockedItems(ITEMS, 'blocker-a', BLOCKS);
    expect(seenByBlocker.some((i) => (i.authorId ?? i.accountId) === 'me')).toBe(false);
    expect(seenByBlocker.some((i) => i.id === 'p-pub-a')).toBe(true);
  });
});
