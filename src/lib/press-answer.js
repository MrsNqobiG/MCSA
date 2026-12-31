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
 * @property {boolean} open an earlier request of this page has no answer yet: the press is written on that one where it can be
 *
 * go: it goes now, on the earlier request if there is one, or as a new one. join: only on the earlier one, and `ask` where that can't be.
 * ask: the question he is left with; undefined: as it is.
 * @param {Press} s @returns {{ go?: boolean, join?: boolean, ask?: 'gone' | 'again' | 'still' | '' }}
 */
export function pressAnswered(s) {
  const asking = s.question === 'asking', pressed = s.waits || asking;
  if (!s.signedIn) {
    if (pressed && s.just) return { go: true }; // nobody is signed in: at once, without a name (operator, 23 Dec)
    if (asking && s.open) return { join: true, ask: 'gone' };
    return pressed || (s.question && !s.open) ? { ask: 'gone' } : {};
  }
  if (!pressed && s.question !== 'gone') return {};
  // another man is here: he sees nothing of it. On an earlier request of the man who pressed it still counts, and that one goes without a name (help-request.js, F307)
  if (s.then && s.then !== s.now) return asking && s.open ? { join: true, ask: '' } : { ask: '' };
  // the phone knew nobody then: he may have signed in since, or somebody else has. He is asked, and not told who pressed
  if (s.then !== s.now) return { ask: 'still' };
  if (pressed && s.on && s.just) return { go: true };
  if (asking) return s.on && s.open ? { join: true } : {}; // he is being asked already
  return { ask: s.waits ? 'again' : 'still' };
}
