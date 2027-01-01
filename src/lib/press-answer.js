/**
 * L949, sixteenth review: he pressed "I'm not safe right now" while nobody could say who is signed in, and now MCSA has answered. What becomes of that press.
 * The one place that decides it. It never goes under the name of a man who may not have pressed, and it is never dropped without a word to whoever may have.
 *
 * @typedef {object} Press
 * @property {boolean} signedIn what MCSA answered
 * @property {boolean} [on] his standing yes to Crisis features
 * @property {string} [then] whom this phone named at the press; '' is nobody
 * @property {string} [now] whom it names now
 * @property {boolean} waits the press went nowhere, and he was told so (x_ticket 'notTried')
 * @property {string} question the question that is up (x_askNow)
 * @property {boolean} just pressed a moment ago (config/crisis-retry.v0.json: stillThatPressSeconds)
 * @property {boolean} open an earlier request of this page has no answer yet, and he reads that it is on its way or waits: the press is written on that one where it can be
 * @property {boolean} [left] an earlier request of this page has no answer yet, whatever he reads about it (this phone could not keep it, or its tries are spent)
 *
 * go: it goes now, on the earlier request if there is one, or as a new one. join: only on the earlier one, and `ask` where that can't be.
 * ask: the question he is left with; undefined: as it is.
 * @param {Press} s @returns {{ go?: boolean, join?: boolean, ask?: 'gone' | 'again' | 'still' | '' }}
 */
export function pressAnswered(s) {
  const asking = s.question === 'asking', early = s.question === 'early', pressed = s.waits || asking;
  if (!s.signedIn) {
    if (pressed && s.just) return { go: true }; // nobody is signed in: at once, without a name (operator, 23 Dec)
    if (asking && s.open) return { join: true, ask: 'gone' };
    return pressed || (s.question && !s.open) ? { ask: 'gone' } : {};
  }
  if (!pressed && !early && s.question !== 'gone') return {};
  // another man is here: he sees nothing of it. On an earlier request of the man who pressed it still counts, and that one goes without a name (help-request.js, F307)
  if (s.then && s.then !== s.now) return pressed && (s.open || s.left) ? { join: true, ask: '' } : { ask: '' };
  // the phone knew nobody then: he may have signed in since, or somebody else has. He is asked, and not told who pressed
  if (s.then !== s.now) return { ask: 'still' };
  if (pressed && s.on && s.just) return { go: true };
  if (asking) return s.on && s.open ? { join: true } : {}; // he is being asked already
  if (early && !s.waits) return {}; // pressed before the app was running, and it is him: that question stands
  return { ask: s.waits ? 'again' : 'still' };
}

/** When he pressed: the two clocks, and whom this phone named then. One clock stands still while a phone sleeps, the other can be changed: only both together say "a moment ago".
 * @typedef {{ ran: number, at: number, who: string }} Tap */
/** @param {string} who @returns {Tap} */
export const tapNow = (who) => ({ ran: performance.now(), at: Date.now(), who });
/** Is the answer still the answer to that press? A clock put back by less than a second says nothing. @param {Tap | null} tap @param {number} seconds */
export function momentAgo(tap, seconds) {
  if (!tap) return false;
  const ran = performance.now() - tap.ran, ago = Date.now() - tap.at, max = seconds * 1000;
  return ran < max && ago > -1000 && ago < max;
}
/** The time of a press that had to wait for "who is signed in here": told with the request. undefined: it went at once, and the request has its own time. @param {Tap} tap */
export const waitedSince = (tap) => (Math.max(performance.now() - tap.ran, Date.now() - tap.at) >= 1000 ? tap.at : undefined);
/** This phone says late that somebody was signed in here. Is he asked now about the press that went nowhere, as he would have been? Only about this very press, and only the man it named.
 * @param {{ yes: boolean, waits: boolean, tap: Tap | null, now: string, seconds: number }} s */
export const askLate = (s) => s.yes && s.waits && momentAgo(s.tap, s.seconds) && s.tap?.who === s.now;
/** He pressed before the app was running, and the note of that is read now. Has this page a press from after it, that goes or has its own question? Then that one speaks for both.
 * @param {number | undefined} at the time in the note; undefined: this phone's clock can't say @param {number} last his last press on this page; 0: none @param {boolean} live that press is on the screen: a line or a question about it */
export const pressedSince = (at, last, live) => live && last > 0 && at !== undefined && last >= at;

