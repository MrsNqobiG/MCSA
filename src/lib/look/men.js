// The men who stand at the fire in the check-in and the rally (operator, 25 Dec 2026). Each is one cut-out picture in a slot
// (Man.svelte). Now: drawn stand-ins in static/men, which stay the picture for Offline-ready and Battery saver. When the
// photographs come: put the transparent WebP in static/look/men under the same name and add the name here. Nothing else changes.
/** @type {Set<string>} */
export const PHOTOGRAPHED = new Set();
/** @param {string} who @param {boolean} photos may photographs show @param {Set<string>} [have] */
export const picture = (who, photos, have = PHOTOGRAPHED) => (photos && have.has(who) ? `/look/men/${who}.webp` : drawn(who));
/** @param {string} who */
export const drawn = (who) => `/men/${who}.webp`;

/** Where men stand in a rally: he is at 0 in the front row, the place at 1 is the viewer's own. Each man the server names takes
 * the next place, and what does not fit is left out, never made up. `x` counts shoulders, `row` 1 is behind.
 * @type {{ x: number, row: 0 | 1 }[]} */
const PLACES = [{ x: -1, row: 0 }, { x: 2, row: 0 }, { x: -2, row: 0 }, { x: -0.5, row: 1 }, { x: 0.5, row: 1 }, { x: -1.5, row: 1 }];
/** @param {string[]} others the men who really stand with him @returns {{ who: string, x: number, row: 0 | 1 }[]} */
export const line = (others) => PLACES.slice(0, others.length).map((p, i) => ({ ...p, who: `stand-${i + 2}` }));
