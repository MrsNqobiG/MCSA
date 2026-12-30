/** X-29: requests here reach nobody's phone: the site runs on the demo rules and sends no real alerts. */
export function demoRequests(e: Record<string, string | undefined>): boolean {
  return e.CLINICAL_RULES_MODE === 'demo' && e.ALERT_SENDER !== 'push';
}
/**
 * L422 (SHOWCASE_PROMPT 10 Nov): the showcase hub exists only in a demo build. Two switches, both server-side: SHOWCASE=on
 * AND the demo's own CLINICAL_RULES_MODE=demo (the setting the demo tools already require). Anything else is off.
 */
export function showcaseOn(e: Record<string, string | undefined>): boolean {
  return e.SHOWCASE === 'on' && e.CLINICAL_RULES_MODE === 'demo';
}
