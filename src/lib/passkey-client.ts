import { browserSupportsWebAuthn, startAuthentication, startRegistration } from '@simplewebauthn/browser';

/**
 * L74 — the browser half of staff passkeys. The ceremony itself is @simplewebauthn/browser's (pinned);
 * this only moves JSON to and from our endpoints, each call with an explicit timeout (CLAUDE.md §4).
 * Returns where to go next, or a plain sentence for the page's status line (⟦COPY-UNREVIEWED⟧).
 */
async function post(path: string, body?: unknown): Promise<{ status: number; json: Record<string, unknown> | null }> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}), signal: ctrl.signal });
    return { status: res.status, json: await res.json().catch(() => null) };
  } finally {
    clearTimeout(t);
  }
}

export type PasskeyResult = { ok: true; next: string } | { ok: false; message: string };

const NOT_SUPPORTED = 'This browser cannot use passkeys. Use the 6-digit code instead.';
const CANCELLED = 'The passkey step was cancelled or timed out. Try again, or use the 6-digit code.';
// L77: the same test the library applies before every ceremony. Checking only that `PublicKeyCredential`
// exists let a browser where it is not a constructor through, and the man saw "cancelled" instead of the
// truth: this browser cannot do passkeys (found on WebKit in the cross-browser run).
const supported = () => typeof window !== 'undefined' && browserSupportsWebAuthn();

export async function enrolPasskey(): Promise<PasskeyResult> {
  if (!supported()) return { ok: false, message: NOT_SUPPORTED };
  try {
    const start = await post('/api/passkeys/register/options');
    if (!start.json?.ok) return { ok: false, message: start.status === 429 ? 'Too many tries. Wait ten minutes.' : 'Could not start. Try again.' };
    const response = await startRegistration({ optionsJSON: start.json.options as Parameters<typeof startRegistration>[0]['optionsJSON'] });
    const done = await post('/api/passkeys/register/verify', response);
    return done.json?.ok ? { ok: true, next: String(done.json.next) } : { ok: false, message: 'That passkey could not be checked. Try again.' };
  } catch {
    return { ok: false, message: CANCELLED };
  }
}

export async function signInWithPasskey(): Promise<PasskeyResult> {
  if (!supported()) return { ok: false, message: NOT_SUPPORTED };
  try {
    const start = await post('/api/passkeys/signin/options');
    if (!start.json?.ok) {
      const r = start.json?.reason;
      return { ok: false, message: r === 'rate_limited' ? 'Too many tries. Wait five minutes and sign in again.' : r === 'no_pending_signin' ? 'This sign-in expired. Start again.' : 'Could not start. Use the 6-digit code.' };
    }
    const response = await startAuthentication({ optionsJSON: start.json.options as Parameters<typeof startAuthentication>[0]['optionsJSON'] });
    const done = await post('/api/passkeys/signin/verify', response);
    return done.json?.ok ? { ok: true, next: String(done.json.next) } : { ok: false, message: 'That passkey did not work. Try again, or use the 6-digit code.' };
  } catch {
    return { ok: false, message: CANCELLED };
  }
}
