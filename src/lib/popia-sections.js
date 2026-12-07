// L134 + L402 gate 7: the notice's sections AS SHOWN — the design's, with the operator's overrides
// (config/copy-overrides.v0.json) put in. One function, used by the A2 screen (mockup-runtime/wire.js) and by the
// consent record (server/consent-wording.ts), so the words he acknowledged are exactly the words he saw.
/** @type {Readonly<Record<string, string>>} section title -> override key */
export const SECTION_OVERRIDE_KEYS = Object.freeze({ 'Who we are': 'whoWeAre', 'Who sees it': 'whoSeesIt', 'Your rights': 'yourRights' });

/**
 * @param {{ title: string, body: string }[]} sections the design's sections
 * @param {Record<string, { value: string } | undefined>} overrides copyOverrides.overrides
 * @returns {{ title: string, body: string }[]}
 */
export function effectivePopiaSections(sections, overrides) {
  return sections.map((ps) => {
    const key = SECTION_OVERRIDE_KEYS[ps.title];
    const o = key ? overrides[key] : undefined;
    return o ? { ...ps, body: o.value } : ps;
  });
}
