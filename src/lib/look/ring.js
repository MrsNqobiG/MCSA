// The ring round the fire on Home (operator, 25 Dec 2026: docs/design/fire-2026-12-25): which posts, where each man sits, how
// it turns. Pure, so every rule is a unit test. It only ever takes posts from the list Home already shows him.
export const MEN = 6;
const LONG = 130; // characters shown by the fire; the whole post is one tap away

/** What Home's list gives the ring for each post (mockup/logic.js and MockupApp build it)
 * @typedef {{ id: string, name: string, av: string, text: string, room: string, time: string, expert?: boolean, kept?: boolean, pending?: boolean,
 *   respectBorder: string, solBorder: string, respectN: number | null, solN: number | null,
 *   open: () => void, openMember: () => void, respect: () => void, solidarity: () => void, report: () => void }} Post */
/** The first six he already sees, in that order. One still on its way stays in the list, where "Take it back" is.
 * @template {{ pending?: boolean }} P @param {P[] | undefined} posts @returns {P[]} */
export const ringPosts = (posts) => (posts ?? []).filter((p) => !p.pending).slice(0, MEN);

/** An odd number of seats, so no man is ever hidden right behind the flame: with an even number of men one seat stays open. @param {number} n */
export const slots = (n) => (n > 1 && n % 2 === 0 ? n + 1 : n);
const wrap = (/** @type {number} */ x, /** @type {number} */ m) => ((x % m) + m) % m;

/** Seat i while the ring stands at `at`: x and y from -1 to 1 (y = 1 is in front), and his size. @param {number} i @param {number} at @param {number} n */
export function place(i, at, n) {
  const a = ((i - at) * 2 * Math.PI) / slots(n), y = Math.cos(a), near = (y + 1) / 2;
  return { x: Math.sin(a), y, scale: 0.58 + 0.42 * near * near, near };
}
/** The nearest seat that has a man in it. @param {number} at @param {number} n */
export function settle(at, n) {
  const m = slots(n), seat = Math.round(at);
  if (wrap(seat, m) < n) return seat;
  return at < seat ? seat - 1 : seat + 1;
}
/** @param {number} at @param {number} n */
export const frontOf = (at, n) => wrap(settle(at, n), slots(n));
/** One man on, or back, past the open seat. @param {number} at @param {1 | -1} way @param {number} n */
export function turn(at, way, n) {
  const next = settle(at, n) + way;
  return wrap(next, slots(n)) < n ? next : next + way;
}
/** The shorter way round to seat i. @param {number} at @param {number} i @param {number} n */
export function toward(at, i, n) {
  const m = slots(n), d = wrap(i - settle(at, n), m);
  return settle(at, n) + (d > m / 2 ? d - m : d);
}

/** @param {string} text */
export function short(text) {
  if (text.length <= LONG) return { text, cut: false };
  let out = '', word = 0;
  // whole signs only: an emoji is several units long
  for (const sign of Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(text), (s) => s.segment) : Array.from(text)) {
    if (out.length + sign.length > LONG) break;
    if (/\s/.test(sign)) word = out.length;
    out += sign;
  }
  return { text: (word > LONG / 2 ? out.slice(0, word) : out).trimEnd() + '…', cut: true };
}
