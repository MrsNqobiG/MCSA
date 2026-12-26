// The men who stand at the fire in the check-in and the rally (operator, 25 Dec 2026). Each is one cut-out picture in a slot
// (Man.svelte). Now: drawn stand-ins in static/men, which stay the picture for Offline-ready and Battery saver. When the
// photographs come: put the transparent WebP in static/look/men under the same name and add the name here. Nothing else changes.
/** @type {Set<string>} */
export const PHOTOGRAPHED = new Set();
/** @param {string} who @param {boolean} photos may photographs show @param {Set<string>} [have] */
export const picture = (who, photos, have = PHOTOGRAPHED) => (photos && have.has(who) ? `/look/men/${who}.webp` : drawn(who));
/** @param {string} who */
export const drawn = (who) => `/men/${who}.webp`;
