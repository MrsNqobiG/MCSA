/**
 * L631 (advisor review of L629): may only a room's members read its details (/about: rules, pins, weekly Fireside)?
 * Yes when the room is sensitive (config), or when its tier is KNOWN and not open (the database row). Design rooms get
 * their row lazily (posts.ts ensureRooms, on the first post or join), so an unknown tier never walls an open room.
 * Migration 0031's CHECK keeps `(tier = 'open') = (NOT sensitive)`; the tier check guards a future non-open tier.
 */
export function membersOnly(cfg: { sensitive: boolean }, tier: string | undefined): boolean {
  return cfg.sensitive || (tier !== undefined && tier !== 'open');
}
