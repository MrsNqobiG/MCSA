/**
 * The coarse device class the content-free net-health beacons carry (Block M; O6): one of four words, from the user
 * agent, never the agent itself. One definition, used by the service worker and the page (O9: no hand copy).
 * @param {string} ua
 * @returns {'android' | 'ios' | 'desktop' | 'other'}
 */
export function deviceClassOf(ua) {
  return /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : /Windows|Macintosh|Linux/i.test(ua) ? 'desktop' : 'other';
}
