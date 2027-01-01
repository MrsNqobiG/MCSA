/**
 * L1700: the files the later screens share, asked for by name before any of those screens (LaterScreen.svelte, and MockupApp.svelte where it
 * fetches one ahead). WebKit asks again for a file it was asked for by name, but never for one that failed inside another: then the
 * screen can't come until the app is opened again. Kept complete by scripts/audit/bundle-budget.mjs.
 * Outline is here already; asking for it this way puts the bundler's own 200-byte helper, which the rest need, in the first load too.
 */
export const shared = () => import('./Outline.svelte').then(() => import('./Icon.svelte')).then(() => Promise.all([import('./EmptyState.svelte'), import('$lib/recovered-client')]));
/** L1700: a later screen about one man, room or lesson opens again on the list it came from: never on somebody else's, and no man's handle in the
 *  address. Every later screen is here or in the plain list of tests/unit/late-shared.test.ts. */
export const LIST = /** @type {Record<string, string>} */ ({ member: 'home', rally: 'home', roomSettings: 'rooms', expertProfile: 'experts', book: 'experts', lesson: 'learn', dm: 'dms', pro1: 'role' });
