// §1 avatar steps (ON-12 ready-made avatars, ON-13 scene): pure helpers (Gemini batch 03 part 3, reviewed 19 Dec).
// The pictures are the pre-made first-party set (config/avatar-presets.v0.json): nothing is generated (a generator needs
// a provider, CLAUDE.md §12.3). Only the chosen picture's number is ever sent, through the existing avatar route.
import flowCfg from '../../config/avatar-flow.v0.json';
import presetsCfg from '../../config/avatar-presets.v0.json';
import { PRESET_KEY } from './avatar-describe.js';

/**
 * @typedef {'all' | 'deep' | 'medium' | 'light' | 'fair'} SkinToneGroup
 * @typedef {{ n: number, src: string, alt: string, tags: readonly string[], from?: number }} AvatarPreset
 * @typedef {{ id: string, name: string, desc: string }} SceneDef
 * @typedef {'saved' | 'signed_out' | 'failed'} AvatarSaveResult
 */

export const AVATAR_FLOW_CONFIG = flowCfg;
/** @type {readonly AvatarPreset[]} */
export const AVATAR_PRESETS = /** @type {AvatarPreset[]} */ (presetsCfg.presets);
/** @type {readonly SceneDef[]} */
export const AVATAR_SCENES = /** @type {SceneDef[]} */ (flowCfg.on13.scenes);

/** F26: a scene picked before he has an account waits here on this phone; once it is saved to his account it goes. Not health data. */
export const SCENE_CHOICE_KEY = 'mcsa.avatar-scene.v1';

/**
 * Determine which skin-tone group a preset belongs to (1–10 deep, 11–20 medium, 21–30 light, 31–40 fair).
 * @param {AvatarPreset} preset
 * @returns {Exclude<SkinToneGroup, 'all'>}
 */
export function toneGroupOfPreset(preset) {
  if (preset.n <= 10) return 'deep';
  if (preset.n <= 20) return 'medium';
  if (preset.n <= 30) return 'light';
  return 'fair';
}

/**
 * Filter the 40 ready-made avatars by skin-tone group and optional search text (capped at 64 chars).
 * @param {readonly AvatarPreset[]} presets
 * @param {{ tone?: SkinToneGroup | string, query?: string }} [opts]
 * @returns {AvatarPreset[]}
 */
export function filterAvatarPresets(presets, { tone = 'all', query = '' } = {}) {
  const cleanTone = ['all', 'deep', 'medium', 'light', 'fair'].includes(String(tone))
    ? /** @type {SkinToneGroup} */ (tone)
    : 'all';
  const q = String(query ?? '').trim().slice(0, 64).toLowerCase();

  return (presets ?? []).filter((p) => {
    if (cleanTone !== 'all' && toneGroupOfPreset(p) !== cleanTone) return false;
    if (!q) return true;
    const hay = `${p.alt} ${p.tags.join(' ')}`.toLowerCase();
    return q.split(/\s+/).every((word) => hay.includes(word));
  });
}

/**
 * Validate a chosen avatar preset number against the 40 presets.
 * @param {unknown} raw
 * @returns {AvatarPreset | null}
 */
export function validateAvatarSelection(raw) {
  const n = Number(raw);
  if (!Number.isInteger(n)) return null;
  return AVATAR_PRESETS.find((p) => p.n === n) ?? null;
}

/**
 * Validate a chosen ON-13 scene id against the 10 scenes.
 * @param {unknown} raw
 * @returns {SceneDef | null}
 */
export function validateSceneSelection(raw) {
  if (typeof raw !== 'string') return null;
  return AVATAR_SCENES.find((s) => s.id === raw) ?? null;
}

/**
 * Save the chosen ready-made picture to his profile through the existing route (POST /api/profile/avatar), sending only
 * its number under the pre-made recipe key, exactly as the A3 describe screen does. Explicit timeout; never throws.
 * @param {number} n
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number }} [opts]
 * @returns {Promise<AvatarSaveResult>}
 */
export async function saveAvatarChoice(n, { fetchImpl = fetch, timeoutMs = 10_000 } = {}) {
  const preset = validateAvatarSelection(n);
  if (!preset) return 'failed';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl('/api/profile/avatar', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ recipe: { [PRESET_KEY]: preset.n } }),
      signal: ctrl.signal
    });
    if (res.status === 401) return 'signed_out';
    return res.ok ? 'saved' : 'failed';
  } catch {
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}
