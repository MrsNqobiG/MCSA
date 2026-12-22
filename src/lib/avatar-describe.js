/** The saved recipe's key for the chosen picture (the route accepts small numbers only, so no free text can be stored). */
export const PRESET_KEY = '6';

/** The picture for a saved recipe, or null for any value that is not one of ours. */
/** @param {Record<string, unknown> | null | undefined} recipe */
export function presetSrc(recipe) {
  const n = recipe?.[PRESET_KEY];
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 40) return null;
  const face = ((n - 1) % 10) + 1, tone = Math.floor((n - 1) / 10); // the set's own numbering: tests/unit/avatar-describe.test.ts checks all 40
  return tone ? `/avatars/tones/a${face}-t${tone}.png` : `/avatars/a${face}.png`;
}

/** Avatars are static stock art until layered art exists (CLAUDE.md Appendix #7): a stable pick per handle. @param {string} handle */
export function stockAvatar(handle) {
  let h = 0;
  for (const ch of String(handle)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return '/avatars/a' + ((h % 10) + 1) + '.png';
}
