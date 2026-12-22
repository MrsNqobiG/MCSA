import cfg from '../../config/avatar-presets.v0.json';

/** L150: his description is matched here, on the phone, and goes nowhere. Only the chosen number is ever saved. */
export const PRESETS = Object.freeze(cfg.presets);

/** Tone words that also describe clothes or hair; they match only within two words of a skin word. */
const AMBIGUOUS_TONE = new Set(['light', 'lighter', 'brown', 'tan', 'medium', 'dark', 'darker', 'deep']);
const SKIN_WORDS = new Set(['skin', 'skinned', 'complexion', 'tone', 'toned']);

/** The saved recipe's key for the chosen picture (the route accepts small numbers only, so no free text can be stored). */
export const PRESET_KEY = '6';

/**
 * The closest pictures, best first: the most matching words wins, ties in set order. With no match it still offers
 * pictures in set order, so he is never left with nothing and nothing pretends to have understood him.
 * @param {string} text @param {number} [count] @returns {{ matched: boolean, picks: typeof cfg.presets }}
 */
export function matchAvatars(text, count = 3) {
  const list = String(text ?? '').toLowerCase().match(/[a-z]+/g) ?? [];
  // L183: skin words that are also clothing words ("light jacket", "brown hat") count only next to a skin word
  /** @param {number} i */
  const nearSkin = (i) => list.slice(Math.max(0, i - 2), i + 3).some((w) => SKIN_WORDS.has(w));
  const words = new Set(list.filter((w, i) => !AMBIGUOUS_TONE.has(w) || nearSkin(i)));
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

/** Avatars are static stock art until layered art exists (CLAUDE.md Appendix #7): a stable pick per handle. @param {string} handle */
export function stockAvatar(handle) {
  let h = 0;
  for (const ch of String(handle)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return '/avatars/a' + ((h % 10) + 1) + '.png';
}
