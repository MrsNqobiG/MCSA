import cfg from '../../config/avatar-presets.v0.json';

/** L150: his description is matched here, on the phone, and goes nowhere. Only the chosen number is ever saved. */
export const PRESETS = Object.freeze(cfg.presets);

/** The saved recipe's key for the chosen picture (the route accepts small numbers only, so no free text can be stored). */
export const PRESET_KEY = '6';

/**
 * The closest pictures, best first: the most matching words wins, ties in set order. With no match it still offers
 * pictures in set order, so he is never left with nothing and nothing pretends to have understood him.
 * @param {string} text @param {number} [count] @returns {{ matched: boolean, picks: typeof cfg.presets }}
 */
export function matchAvatars(text, count = 3) {
  const words = new Set(String(text ?? '').toLowerCase().match(/[a-z]+/g) ?? []);
  const scored = PRESETS.map((p, i) => ({ p, i, score: p.tags.filter((t) => words.has(t)).length }));
  const matched = scored.some((s) => s.score > 0);
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  return { matched, picks: scored.slice(0, count).map((s) => s.p) };
}

/** The picture for a saved recipe, or null for any value that is not one of ours. */
/** @param {Record<string, unknown> | null | undefined} recipe */
export function presetSrc(recipe) {
  const n = recipe?.[PRESET_KEY];
  return PRESETS.find((p) => p.n === n)?.src ?? null;
}
