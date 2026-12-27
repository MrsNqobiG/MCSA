// N4 PIN (Gemini batch 04 part 2, reviewed 19 Dec 2026): on-phone PIN hashing and checking with the browser's own Web
// Crypto PBKDF2-HMAC-SHA256 (an established primitive; no crypto of our own). Never stores the PIN itself, never leaves
// the phone; log-out and account deletion clear localStorage (MockupApp wipeDevice), so the record goes with them.
// The help card (/help) never asks for or checks this PIN.
// ON since L1101 (static/theme-boot.js, pin-gate.svelte.js). A 4-6 digit PIN hashed on the phone is a deterrent against someone who
// picks the phone up, not protection against a person who copies its storage.
import cfg from '../../config/onboarding-part2.v0.json';

export const PIN_STORAGE_KEY = 'mcsa.pin.v1';
/** ON-09, ON-20: the PIN is offered once. Kept as a yes and nothing else. */
export const PIN_OFFERED_KEY = 'mcsa.pin.offered.v1';
export function pinOffered() { try { localStorage.setItem(PIN_OFFERED_KEY, '1'); return true; } catch { return false; } }
const TRIES = 'mcsa.pin.tries.v1';
const PBKDF2_ITERATIONS = 100_000;

/**
 * Validate a 4–6 digit numeric PIN string at the boundary.
 * @param {unknown} raw
 * @returns {{ ok: true, pin: string } | { ok: false, reason: 'invalid_pin' }}
 */
export function validatePinFormat(raw) {
  if (typeof raw !== 'string') return { ok: false, reason: 'invalid_pin' };
  const clean = raw.trim();
  if (!/^\d{4,6}$/.test(clean)) return { ok: false, reason: 'invalid_pin' };
  return { ok: true, pin: clean };
}

/**
 * Validate a new PIN and its confirmation field (N4 set).
 * @param {unknown} pin
 * @param {unknown} confirm
 * @returns {{ ok: true, pin: string } | { ok: false, reason: 'invalid_pin' | 'mismatch' }}
 */
export function validatePinPair(pin, confirm) {
  const first = validatePinFormat(pin);
  if (!first.ok) return first;
  if (typeof confirm !== 'string' || confirm.trim() !== first.pin) {
    return { ok: false, reason: 'mismatch' };
  }
  return first;
}

/** @param {Uint8Array} bytes @returns {string} */
function toBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

/** @param {string} b64 @returns {Uint8Array} */
function fromBase64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Constant-time equality over two byte arrays of equal length.
 * @param {Uint8Array} a
 * @param {Uint8Array} b
 * @returns {boolean}
 */
function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/**
 * Derive a 256-bit PBKDF2-SHA256 digest from a validated PIN and 16-byte salt.
 * @param {string} pin
 * @param {Uint8Array} salt
 * @param {number} iterations
 * @returns {Promise<Uint8Array>}
 */
async function deriveDigest(pin, salt, iterations) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: /** @type {BufferSource} */ (salt), iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

/**
 * Hash a 4–6 digit PIN on-device with a fresh 16-byte random salt.
 * @param {string} pin
 * @returns {Promise<{ v: 1, salt: string, hash: string, iterations: number }>}
 */
export async function hashPinOnDevice(pin) {
  const check = validatePinFormat(pin);
  if (!check.ok) throw new Error('PIN must be 4 to 6 digits');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const digest = await deriveDigest(check.pin, salt, PBKDF2_ITERATIONS);
  return {
    v: 1,
    salt: toBase64(salt),
    hash: toBase64(digest),
    iterations: PBKDF2_ITERATIONS
  };
}

/**
 * Verify a candidate PIN against a stored PBKDF2 record in constant time.
 * @param {string} candidate
 * @param {{ v?: number, salt?: string, hash?: string, iterations?: number } | null | undefined} record
 * @returns {Promise<boolean>}
 */
export async function verifyPinOnDevice(candidate, record) {
  const check = validatePinFormat(candidate);
  if (!check.ok || !record || record.v !== 1 || !record.salt || !record.hash) return false;
  const iterations = Number(record.iterations);
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 500_000) return false;
  try {
    const salt = fromBase64(record.salt);
    const expected = fromBase64(record.hash);
    const actual = await deriveDigest(check.pin, salt, iterations);
    return constantTimeEqual(actual, expected);
  } catch {
    return false;
  }
}

/**
 * Read the stored PIN record from localStorage (returns null if absent or malformed).
 * @returns {{ v: 1, salt: string, hash: string, iterations: number } | null}
 */
export function readStoredPin() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.v === 1 && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Save a newly hashed PIN record on this phone.
 * @param {string} pin
 * @param {string} [who] a tag for the man signed in here (private-wipe.js), never his handle
 */
export async function savePinOnDevice(pin, who = '') {
  const record = { ...(await hashPinOnDevice(pin)), ...(who ? { who } : {}) };
  noTries(); pinOffered();
  localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(record));
  return record;
}

/** Remove the PIN record from this phone. @returns {boolean} whether it is gone */
export function removeStoredPin() {
  try {
    localStorage.removeItem(PIN_STORAGE_KEY);
    localStorage.removeItem(TRIES);
    return true;
  } catch {
    return false;
  }
}

/** How many wrong tries, and until when he waits. Kept on the phone, so loading the page again does not start it over. @returns {{ n: number, until: number }} */
function tries() {
  try { const t = JSON.parse(localStorage.getItem(TRIES) ?? 'null'); if (Number.isInteger(t?.n) && Number.isFinite(t?.until)) return t; } catch { /* unreadable: none */ }
  return { n: 0, until: 0 };
}
/** Seconds he still has to wait; 0: he can try. Never longer than the longest wait, also when the phone's clock was changed. @returns {number} */
export const triesLeftIn = () => Math.min(Math.max(0, Math.ceil((tries().until - Date.now()) / 1000)), Math.max(...cfg.n4.waitSeconds));
/** One more wrong PIN. Nothing is ever deleted for it. @returns {number} seconds to wait */
export function wrongTry() {
  const n = tries().n + 1, { freeTries, waitSeconds } = cfg.n4, over = n - freeTries;
  const s = over < 0 ? 0 : waitSeconds[Math.min(over, waitSeconds.length - 1)];
  try { localStorage.setItem(TRIES, JSON.stringify({ n, until: s ? Date.now() + s * 1000 : 0 })); } catch { /* full: the wait is not kept */ }
  return s;
}
export function noTries() { try { localStorage.removeItem(TRIES); } catch { /* storage blocked */ } }
