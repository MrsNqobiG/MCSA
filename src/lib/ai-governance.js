/**
 * L75 — the legal gate for AI on real people's content (operator/OPERATOR_AI_v1.md). Plain JS, shared
 * by the server's start-up check and the tests. It reuses the clinical rules' attestation format
 * (src/lib/clinical-signature.js): a signature is a lawyer's RECORDED attestation over the exact
 * content (scope, data sent, legal references) — any later edit changes the hash and voids it.
 *
 * Modes:
 *   'off'       — the default everywhere. No AI request is ever made.
 *   'synthetic' — only seeded, synthetic (is_demo) content may be sent. For CI and the demo.
 *   'live'      — real content. REFUSES TO START unless the governance file is signed, intact, and
 *                 every legal reference is filled; and never with the fake test provider.
 */
import { ruleSetState } from './clinical-signature.js';

export const AI_MODES = /** @type {const} */ (['off', 'synthetic', 'live']);
export const LEGAL_FIELDS = ['s72Basis', 'operatorAgreementRef', 'piaRef', 'privacyNoticeRef', 'dataRetentionAtProvider'];

/**
 * @param {'off' | 'synthetic' | 'live'} mode
 * @param {Record<string, any> | null | undefined} governance  config/ai-governance.v0.json
 * @param {'anthropic' | 'fake'} provider
 * @returns {{ mode: 'off' | 'synthetic' | 'live', provider: 'anthropic' | 'fake', signoff: { state: string, reason?: string } }}
 */
export function checkAiGate(mode, governance, provider) {
  const signoff = ruleSetState(governance);
  if (mode === 'live') {
    if (provider === 'fake') {
      throw new Error('REFUSING TO START: AI_MODE=live with AI_PROVIDER=fake. The fake provider exists for tests only and never answers for a real man\'s content.');
    }
    const legal = governance?.legal ?? {};
    const missing = LEGAL_FIELDS.filter((k) => typeof legal[k] !== 'string' || !legal[k].trim());
    if (signoff.state !== 'signed' || missing.length) {
      throw new Error(
        `REFUSING TO START: AI_MODE=live needs the lawyer's recorded sign-off in config/ai-governance.v0.json ` +
          `(signature: ${signoff.state}${signoff.reason ? ' — ' + signoff.reason : ''}${missing.length ? '; missing: ' + missing.join(', ') : ''}). ` +
          'Until then run AI_MODE=synthetic (synthetic content only) or off.'
      );
    }
  }
  return { mode, provider, signoff };
}
