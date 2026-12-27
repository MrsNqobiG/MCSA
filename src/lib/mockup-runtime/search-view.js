import { PAGE, searchResults } from './search.js';

/**
 * L1122: what the search screen (A16) shows for the words in its box. It was part of wire.js, which every first visit downloads.
 * Signed in: rooms, verified experts, tracks and the real posts already loaded. Signed out: the design's own demo rows, filtered
 * the same way (the screen carries DEMO DATA).
 * @param {any} from the view model, with searchWith when the app runs in the browser
 */
export function searchView(from) {
  if (!from.searchWith) return from;
  const { s, logic, host, people, rooms } = from.searchWith, v = { ...from };
  const q = String(s.x_searchQ ?? '');
  v.searchBox = q;
  if (host.signedIn()) {
    v.searchResults = searchResults({ q, tab: s.searchTab ?? 'All', go: (sc, extra) => logic.go(sc, extra), rooms: rooms(), posts: (s.posts ?? []).filter((/** @type {any} */ p) => !p.kept), experts: s.x_experts ?? [], tracks: v.tracks ?? [], people });
    // F25: his own words from this visit only: in memory, never kept on the phone or sent. One counts when it led somewhere.
    const words = q.trim(), past = /** @type {string[]} */ (s.x_searches ?? []);
    v.recentSearches = past;
    v.searchQ = words;
    v.openPost = (/** @type {string} */ id) => host.openPost(id);
    v.searchAgain = (/** @type {string} */ w) => logic.setState({ x_searchQ: w });
    v.clearSearches = () => logic.setState({ x_searches: [] });
    // L829: thirty at a time, and never a silent cut. New words, or another tab, start at the top again.
    const forWhat = (s.searchTab ?? 'All') + '|' + words, total = v.searchResults.length, more = s.x_searchMore;
    const upTo = more?.for === forWhat ? more.upTo : PAGE;
    if (total > PAGE) v.searchCount = { shown: Math.min(upTo, total), total };
    if (total > upTo) v.searchMore = () => logic.setState({ x_searchMore: { for: forWhat, upTo: upTo + PAGE } });
    v.searchResults = v.searchResults.slice(0, upTo);
    if (words) v.searchResults = v.searchResults.map((/** @type {any} */ r) => (r.empty ? r : { ...r, open: () => { logic.setState({ x_searches: [words, ...past.filter((w) => w !== words)].slice(0, 5) }); r.open(); } }));
  } else if (q.trim()) {
    const n = q.trim().toLowerCase();
    const kept = v.searchResults.filter((/** @type {{ title: string, sub: string }} */ r) => (r.title + ' ' + r.sub).toLowerCase().includes(n));
    v.searchResults = kept.length ? kept : searchResults({ q, tab: 'All', go: () => {}, rooms: [], posts: [], experts: [], tracks: [], people: {} });
  }
  return v;
}
