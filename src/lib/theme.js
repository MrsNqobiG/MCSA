// L423 — dark/light (the operator, 10 Nov: "how to we get a light mode"; WEBSITE_LOOK_PROMPT step 2). Dark is the
// default, as on the website; light is a remembered choice, on this phone only. static/theme-boot.js applies the stored
// choice before first paint; this module changes it at once. The help and crisis screens keep their own plain palette in
// both (src/lib/generated/tokens.css).
export const THEME_KEY = 'mcsa.theme.v1';

/** @param {{ getItem(k: string): string | null } | undefined} [storage] @returns {'dark' | 'light'} */
export function readTheme(storage = globalThis.localStorage) {
  try { return storage?.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
}

/**
 * @param {'dark' | 'light'} mode
 * @param {{ setItem(k: string, v: string): void, removeItem(k: string): void } | undefined} [storage]
 * @param {{ documentElement?: { setAttribute(k: string, v: string): void, removeAttribute(k: string): void } } | undefined} [doc]
 * @returns {boolean} whether the phone kept the choice
 */
export function setTheme(mode, storage = globalThis.localStorage, doc = globalThis.document) {
  const light = mode === 'light';
  const el = doc?.documentElement;
  if (el) { if (light) el.setAttribute('data-theme', 'light'); else el.removeAttribute('data-theme'); }
  try {
    if (light) storage?.setItem(THEME_KEY, 'light'); else storage?.removeItem(THEME_KEY);
    return Boolean(storage);
  } catch { return false; }
}
