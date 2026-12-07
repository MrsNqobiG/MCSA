/**
 * L422 (SHOWCASE_PROMPT 10 Nov): the showcase hub exists only in a demo build. Two switches, both server-side: SHOWCASE=on
 * AND the demo's own CLINICAL_RULES_MODE=demo (the setting the demo tools already require). Anything else is off.
 */
export function showcaseOn(e: Record<string, string | undefined>): boolean {
  return e.SHOWCASE === 'on' && e.CLINICAL_RULES_MODE === 'demo';
}
