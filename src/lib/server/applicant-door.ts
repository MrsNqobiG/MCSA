/**
 * F236 — a professional nobody has checked yet reads nothing a man wrote (CLAUDE.md §4). Closed by default: a path not named here is
 * closed to him, so a new community page is closed from its first day. Open: help and care, everything about himself and his own file,
 * and the staff pages, which each answer for themselves.
 */
const OPEN_API = ['auth', 'crisis', 'consent', 'me', 'checkin', 'health', 'telemetry', 'passkeys', 'notices', 'notifications', 'contact', 'bookings', 'experts', 'share-details', 'alerts', 'goodbye', 'learn', 'expert', 'verify', 'moderate', 'review', 'admin'];
const OPEN_PAGES = ['help', 'care', 'safety', 'safety-plan', 'for-family', 'worried', 'directory', 'bookings', 'tools', 'journal', 'goals', 'better-man', 'privacy', 'settings', 'signin', 'recover', 'session-expired', 'mfa', 'goodbye',
  'appeals', 'access', 'lock', 'system', 'staff', 'expert', 'verify', 'moderate', 'review', 'admin'];
const CLOSED_PARTS = ['/better-man/brothers-fund', '/better-man/tasks', '/better-man/plans/cosign', '/better-man/challenges'];
const COMMUNITY_SCREENS = new Set(['home', 'feed', 'rooms', 'room', 'map', 'dms', 'dm', 'rally', 'member', 'search', 'saved']);
export function openToApplicant(url: URL): boolean {
  const path = url.pathname.replace(/\/__data\.json$/, '').replace(/\/+$/, ''), [, first = '', second = ''] = path.split('/');
  if (!first) return !COMMUNITY_SCREENS.has(url.searchParams.get('screen') ?? '');
  if (first === 'api') return OPEN_API.includes(second);
  if (CLOSED_PARTS.some((p) => path === p || path.startsWith(p + '/'))) return false;
  return OPEN_PAGES.includes(first) || first === '_app' || (!second && first.includes('.')); // the app's own files, at the root
}
