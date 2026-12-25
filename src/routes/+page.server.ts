import type { PageServerLoad } from './$types';
import { INDEX } from '$lib/mockup/logic.js';
import { HANDLE_RE } from '$lib/server/handle';
import { demoRequests } from '$lib/server/showcase';
import rallyCfg from '../../config/rally.v0.json';

/**
 * The app IS the converted mock-up. `?screen=` / `?overlay=` deep-link to any of its
 * screens (used by the screen-parity and crisis-path audits, and handy for demos);
 * values are validated against the mock-up's own INDEX, never trusted.
 */
const SCREEN_IDS = new Set((INDEX as [string, string, string][]).map(([, id]) => id));
const OVERLAYS = new Set(['checkin', 'sticker']);

export const load: PageServerLoad = ({ url }) => {
  const s = url.searchParams.get('screen') ?? '';
  const o = url.searchParams.get('overlay') ?? '';
  const man = url.searchParams.get('man') ?? '';
  return {
    startMan: s === 'member' && HANDLE_RE.test(man) ? man : '',
    startScreen: SCREEN_IDS.has(s) && !OVERLAYS.has(s) ? s : 'landing',
    startOverlay: OVERLAYS.has(o) ? o : '',
    dmUnlocked: url.searchParams.get('dm') !== 'locked',
    rallyTiming: rallyCfg.timing,
    demo: demoRequests(process.env) // X-29: the same for everyone, so the kept page may hold it
  };
};
