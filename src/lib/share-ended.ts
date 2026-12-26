/** L835 (operator, 26 Dec 2026): the only words about a share that ended, the same whatever ended it. Never who, never why. */
const over = (what: 'plan' | 'goal') => `This ${what} is no longer shared.`;
/** the man who asked for support */
export const endedForOwner = (what: 'plan' | 'goal') => `${over(what)} You can ask someone else.`;
/** the man he had asked */
export const endedForSupporter = over;
