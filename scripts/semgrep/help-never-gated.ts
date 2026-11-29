// semgrep --test fixture for the help-never-gated rules (never imported by the app)
// ruleid: mcsa-help-never-gated-by-consent
import { hasConsent } from '$lib/server/identity';
// ruleid: mcsa-help-never-gated-by-consent
import { hasConsent as consentGiven } from '$lib/server/identity';
// ruleid: mcsa-help-never-gated-by-consent
import * as identity from '$lib/server/identity';
import { json, error, text, fail, redirect } from '@sveltejs/kit';
declare const NOT_YOURS: { ok: false; helpUrl: '/help' };
declare const SOME_BODY: { ok: false };

export async function POST(a: string) {
  // ruleid: mcsa-help-never-gated-by-consent
  if (!(await hasConsent(a, 'crisis_features')))
    // ruleid: mcsa-crisis-response-carries-help
    return json({ ok: false, reason: 'consent_required' }, { status: 403 });
  // ruleid: mcsa-help-never-gated-by-consent
  if (!(await identity.hasConsent(a, 'crisis_features'))) return json({ ok: false, helpUrl: '/help' });
  // ruleid: mcsa-crisis-response-carries-help
  if (!a) error(400, 'bad');
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'y') return json(SOME_BODY, { status: 400 });
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'z') return text('no');
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'w') return new Response('no', { status: 500 });
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'v') return fail(400, { ok: false });
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'u') return Response.json({ ok: false });
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 't') redirect(303, '/elsewhere');
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'q') return Response.redirect('/elsewhere', 303);
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 's') return json({ ok: false, helpUrl: undefined });
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'r') return json({ ok: false, helpUrl: '/somewhere-else' });
  // ok: mcsa-crisis-response-carries-help
  if (a === 'x') return json(NOT_YOURS, { status: 409 });
  // ok: mcsa-crisis-response-carries-help
  return json({ ok: false, helpUrl: '/help', reason: 'error', consentGiven }, { status: 500 });
}

// L903c: a bare call that is NOT the import (a shadowing parameter); only `hasConsent(...)` sees it
export async function shadowed(hasConsent: (a: string, p: string) => Promise<boolean>, a: string) {
  // ruleid: mcsa-help-never-gated-by-consent
  return hasConsent(a, 'crisis_features');
}
