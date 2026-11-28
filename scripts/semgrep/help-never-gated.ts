// semgrep --test fixture for the help-never-gated rules (never imported by the app)
// ruleid: mcsa-help-never-gated-by-consent
import { hasConsent } from '$lib/server/identity';
import { json, error } from '@sveltejs/kit';
declare const NOT_YOURS: { ok: false; helpUrl: '/help' };

export async function POST(a: string) {
  // ruleid: mcsa-help-never-gated-by-consent
  if (!(await hasConsent(a, 'crisis_features')))
    // ruleid: mcsa-crisis-response-carries-help
    return json({ ok: false, reason: 'consent_required' }, { status: 403 });
  // ruleid: mcsa-crisis-response-carries-help
  if (!a) error(400, 'bad');
  // ok: mcsa-crisis-response-carries-help
  if (a === 'x') return json(NOT_YOURS, { status: 409 });
  // ok: mcsa-crisis-response-carries-help
  return json({ ok: false, helpUrl: '/help', reason: 'error' }, { status: 500 });
}
