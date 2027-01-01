import { env as raw } from './private-env.js'; // L722: Kit 3 ($app/env/private, declared in src/env.ts)
import { z } from 'zod';
import { checkClinicalRules, CLINICAL_FILES } from '../clinical-signature.js';
import { checkAiGate } from '../ai-governance.js';
import aiGovernance from '../../../config/ai-governance.v0.json';
import lexicon from '../../../config/lexicon.v2.json';
import triage from '../../../config/triage.v0.json';
import gbv from '../../../config/gbv.v0.json';

/**
 * Environment validation (CLAUDE.md §4: env vars only, validated at startup).
 * AGE_POLICY is mandatory — the server refuses to serve anything without it
 * (Gate 0.6). Validation is lazy-once so `vite build`'s analysis pass (which has
 * no environment) can import server modules; the first real request validates.
 */
const EnvSchema = z.object({
  AGE_POLICY: z.enum(['18_PLUS', 'INCLUDE_16_17']),
  SESSION_SECRET: z.string().min(32),
  PG_URL_OPERATIONAL: z.string().url().optional(),
  PG_URL_CLINICAL: z.string().url().optional(),
  PG_URL_ANALYTICS: z.string().url().optional(),
  PG_URL_AUDIT: z.string().url().optional(),
  PG_URL_CHANNEL: z.string().url().optional(),
  PG_URL_MONITOR: z.string().url().optional(), // metadata-only credential (migration 0011)
  CLINICAL_FIELD_KEY: z
    .string()
    .regex(/^[0-9a-f]{64}$/i, 'CLINICAL_FIELD_KEY must be 32 bytes hex (separate key management)')
    .optional(),
  // MCS2 key ring (crypto.ts): "<id>:<64 hex>,<id>:<64 hex>", id 1-255. Unset: CLINICAL_FIELD_KEY is key id 1.
  FIELD_KEYS: z.string().regex(/^[1-9]\d{0,2}:[0-9a-f]{64}(,[1-9]\d{0,2}:[0-9a-f]{64})*$/i, 'FIELD_KEYS must be <id>:<64 hex>, comma separated').optional(),
  FIELD_ACTIVE_KEY_ID: z.string().regex(/^[1-9]\d{0,2}$/, 'FIELD_ACTIVE_KEY_ID must be a key id').optional(),
  FIELD_WRITE_FORMAT: z.enum(['v1', 'mcs2']).optional(), // unset = v1, which the version before L942 can read (crypto.ts writesMcs2)
  ALLOW_LEGACY_FIELD_FORMAT: z.enum(['true', 'false']).optional(), // anything but 'false' reads v1; WP-5 sets 'false'
  // ST3: 'enforce' refuses to start on unsigned or tampered clinical rules; 'demo' starts and says so.
  // Unset: production enforces, development and tests are demo.
  CLINICAL_RULES_MODE: z.enum(['enforce', 'demo']).optional(),
  // L75 (operator/OPERATOR_AI_v1.md): AI off by default; 'synthetic' sends only seeded is_demo content;
  // 'live' refuses to start without the lawyer's recorded sign-off (config/ai-governance.v0.json).
  AI_MODE: z.enum(['off', 'synthetic', 'live']).optional(),
  AI_PROVIDER: z.enum(['anthropic', 'fake']).optional(), // 'fake' = deterministic, for tests only; never with live
  ANTHROPIC_API_KEY: z.string().min(1).optional(), // server-only secret; never PUBLIC_, never logged
  // L95: test environments only. The limits are SHARED across processes now, so one hour of e2e + load + gameday
  // against one database counts together; a test server may scale every auth/write limit up. Production refuses it.
  // Never applies to the help path, which has no limit at all.
  RATE_LIMIT_MULTIPLIER: z.coerce.number().int().min(1).max(100).optional(),
  // SG4: staff alerts. 'push' refuses to start without its keys: an alert that can never leave must not look switched on.
  ALERT_SENDER: z.enum(['none', 'fake', 'push']).optional(),
  VAPID_PUBLIC_KEY: z.string().regex(/^[\w-]{87}$/).optional(),
  VAPID_PRIVATE_KEY: z.string().regex(/^[\w-]{43}$/).optional(), // server-only secret
  VAPID_SUBJECT: z.string().regex(/^(mailto:|https:\/\/)/).optional(), // who the push services may contact
  SMS_SENDER: z.enum(['off', 'winsms']).optional(),
  WINSMS_API_KEY: z.string().min(1).optional() // server-only secret
}).superRefine((e, ctx) => {
  const refuse = (field: string, message: string) => ctx.addIssue({ code: 'custom', path: [field], message });
  if (e.ALERT_SENDER === 'push' && !(e.VAPID_PUBLIC_KEY && e.VAPID_PRIVATE_KEY && e.VAPID_SUBJECT)) refuse('ALERT_SENDER', 'push needs VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT');
  if (e.SMS_SENDER === 'winsms' && !e.WINSMS_API_KEY) refuse('SMS_SENDER', 'winsms needs WINSMS_API_KEY');
  // the old form knows one key and must stay readable, so neither a key change nor closing the old form comes before writing the new one
  if (e.FIELD_WRITE_FORMAT !== 'mcs2' && (e.ALLOW_LEGACY_FIELD_FORMAT === 'false' || (e.FIELD_KEYS && e.FIELD_ACTIVE_KEY_ID !== '1'))) refuse('FIELD_WRITE_FORMAT', 'must be mcs2 before the active key changes or the old format is turned off');
  if (!e.FIELD_KEYS) {
    if (e.FIELD_ACTIVE_KEY_ID && e.FIELD_ACTIVE_KEY_ID !== '1') refuse('FIELD_ACTIVE_KEY_ID', 'without FIELD_KEYS the only key id is 1');
    return;
  }
  const ids = e.FIELD_KEYS.split(',').map((pair) => Number(pair.split(':')[0]));
  if (ids.some((id) => id > 255)) refuse('FIELD_KEYS', 'a key id must be 1 to 255');
  if (new Set(ids).size !== ids.length) refuse('FIELD_KEYS', 'a key id appears twice');
  if (!ids.includes(Number(e.FIELD_ACTIVE_KEY_ID))) refuse('FIELD_ACTIVE_KEY_ID', 'must name a key id in FIELD_KEYS');
  // Values sealed with no ring are under id 1 = CLINICAL_FIELD_KEY, so id 1 must never mean two keys. Once
  // FIELD_WRITE_FORMAT is mcs2, every live writer seals per row under the active key; until then most write v1, which knows no key id
  // and no row (crypto.ts seal). Values written before stay v1 or under id 1 until the re-seal tool (part B, tools/rekey-fields.mjs) moves them. So CLINICAL_FIELD_KEY stays in the ring as id 1 while v1 can
  // be read (a ring without it would start, then lose every older help request's words). Key 1 is retired only after the
  // re-seal reports nothing left, by turning legacy reading off AND removing CLINICAL_FIELD_KEY (docs/runbooks/field-key-rotation.md):
  // a key still set is never silently unused.
  const pairs = e.FIELD_KEYS.toLowerCase().split(',');
  const retired = !e.CLINICAL_FIELD_KEY && e.ALLOW_LEGACY_FIELD_FORMAT === 'false';
  if (!retired && (!e.CLINICAL_FIELD_KEY || !pairs.includes(`1:${e.CLINICAL_FIELD_KEY.toLowerCase()}`))) {
    refuse('FIELD_KEYS', 'while v1 values can be read, CLINICAL_FIELD_KEY must be set and in the ring as key id 1 (to retire it, see the key-rotation runbook)');
  }
  if (retired && ids.includes(1)) refuse('FIELD_KEYS', 'key id 1 is CLINICAL_FIELD_KEY for ever: give a new key a new id, or set CLINICAL_FIELD_KEY again if this is that key');
  // The key id is not in the associated data: its only protection is that different ids mean different keys.
  const values = pairs.map((pair) => pair.split(':')[1]);
  if (new Set(values).size !== values.length) refuse('FIELD_KEYS', 'the same key appears under two ids');
});

export type Env = z.infer<typeof EnvSchema>;
let cached: Env | null = null;

/** The ring as id -> master key. The value has already passed the checks above. */
export function parseFieldKeys(value: string): Map<number, Buffer> {
  return new Map(value.split(',').map((pair) => {
    const [id, hex] = pair.split(':');
    return [Number(id), Buffer.from(hex, 'hex')] as [number, Buffer];
  }));
}

/**
 * For the release only (tools/release.mjs): a database and no key at all never goes live. A server that is running without one
 * is not refused, because "I'm not safe" with no words needs no key and is still stored. What such a server can't do:
 *  - keep any words, or a check-in. A request sent with words is stored without them and says so; a heavy check-in's own request is stored,
 *    and the check-in waits on his phone and is sent again. Nobody can write in a care thread;
 *  - ring any staff phone (their addresses don't open), or let a professional with a second factor in without a recovery code. So
 *    a stored request may be seen by nobody but a professional who is already signed in and looking at the queue.
 * The monitor writes an incident that a person has to look for. It calls nobody (docs/runbooks/field-key-rotation.md, 4).
 */
export function releaseEnv(): Env {
  const e = env();
  const stores = ['PG_URL_OPERATIONAL', 'PG_URL_CLINICAL', 'PG_URL_ANALYTICS', 'PG_URL_AUDIT', 'PG_URL_CHANNEL', 'PG_URL_MONITOR'] as const, missing = stores.filter((s) => !e[s]);
  // with one of them left out or mistyped, the migrations would run, the key check would blame a slow database, and a store would be shut for the men
  if (missing.length && (missing.length < stores.length || process.env.PG_URL_OWNER)) throw new Error(`REFUSING TO START: ${missing.join(', ')}: not set. A server with a database needs all of these`);
  // a password with a stray % in it can't be decoded: provision-db would stop on it, but only after the migrations have run. Never printed
  const part = (s: string, of: 'username' | 'password') => { try { return decodeURIComponent(new URL(String(set[s]))[of]); } catch { return ''; } };
  // one login for two stores would hold both roles, and the wall between the stores is gone without a sign (tools/provision-db.mjs grants by login)
  const set: Record<string, unknown> = { ...e, PG_URL_OWNER: process.env.PG_URL_OWNER }, bent = [...stores, 'PG_URL_OWNER'].filter((s) => { try { const u = new URL(String(set[s])); decodeURIComponent(u.username); decodeURIComponent(u.password); return false; } catch { return Boolean(set[s]); } }), login = (s: string) => part(s, 'username'), all = [...stores, 'PG_URL_OWNER'].filter((s) => login(s));
  if (bent.length) throw new Error(`REFUSING TO START: ${bent.join(', ')}: not a valid address. A % or another special sign in a password has to be written in its coded form (docs/DEPLOY.md)`);
  const same = all.filter((s) => all.some((o) => o !== s && login(o) === login(s)));
  if (same.length) throw new Error(`REFUSING TO START: ${same.join(', ')}: the same database login. Each store needs one of its own, and none may be the owner's`);
  // the right address can't be known here, only one that can't be right: with it every form a man sends is refused
  const origin = process.env.ORIGIN;
  if (origin && !(URL.canParse(origin) && new URL(origin).origin === origin && /^(https:|http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$))/.test(origin))) throw new Error('REFUSING TO START: ORIGIN: must be the public address alone, like https://example.org, with no path and no slash at the end (http:// only for this machine itself)');
  // the examples in .env.example are on the internet: what is sealed under that key, or signed with that word, anybody can open. Only the key that is written with: one that is only read with must stay until the re-seal has run
  const writes = e.FIELD_KEYS ? parseFieldKeys(e.FIELD_KEYS).get(Number(e.FIELD_ACTIVE_KEY_ID))?.toString('hex') : e.CLINICAL_FIELD_KEY;
  if (writes && /^(..)\1*$/.test(writes)) throw new Error('REFUSING TO START: FIELD_KEYS: the key in use is the example, not a secret. Make one (docs/DEPLOY.md)');
  if (/^change-me/i.test(e.SESSION_SECRET)) throw new Error('REFUSING TO START: SESSION_SECRET: this is the example, not a secret. Make one (docs/DEPLOY.md)');
  // the release sets the store passwords to what stands here, so the example one would be put on the live logins
  const known = [...stores, 'PG_URL_OWNER'].filter((s) => /^change-me/i.test(part(s, 'password')));
  if (known.length) throw new Error(`REFUSING TO START: ${known.join(', ')}: the password is the example, not a secret. Make one for each (docs/DEPLOY.md)`);
  if (!e.CLINICAL_FIELD_KEY && !e.FIELD_KEYS && (e.PG_URL_CLINICAL || e.PG_URL_OPERATIONAL)) throw new Error('REFUSING TO START: FIELD_KEYS: a server with a database needs a field key: without one no words can be stored or read');
  return e;
}

export function env(): Env {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(raw);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    const missingAge = parsed.error.issues.some((i) => i.path[0] === 'AGE_POLICY');
    throw new Error(
      missingAge
        ? `REFUSING TO START: AGE_POLICY is not set (18_PLUS | INCLUDE_16_17). Gate 0.6 recorded 18_PLUS. Also: ${detail}`
        : `REFUSING TO START: invalid environment — ${detail}`
    );
  }
  if ((parsed.data.RATE_LIMIT_MULTIPLIER ?? 1) > 1 && process.env.NODE_ENV === 'production' && raw.CI !== 'true') {
    throw new Error('REFUSING TO START: RATE_LIMIT_MULTIPLIER is a test setting; a production server keeps the real limits');
  }
  // ST3 (staff-trust addendum v1): the same refuse-to-start pattern as AGE_POLICY, for clinical rules
  const mode = parsed.data.CLINICAL_RULES_MODE ?? (process.env.NODE_ENV === 'production' ? 'enforce' : 'demo');
  const sets = [lexicon, triage, gbv].map((ruleSet, i) => ({ file: CLINICAL_FILES[i], ruleSet }));
  rules = checkClinicalRules(mode, sets); // throws REFUSING TO START in enforce mode unless every set is signed and intact
  ai = checkAiGate(parsed.data.AI_MODE ?? 'off', aiGovernance, parsed.data.AI_PROVIDER ?? 'anthropic'); // L75: throws in live without the sign-off
  cached = parsed.data;
  return cached;
}

/** ST3: the clinical-rules state for the staff banner and the (proposed) Clinical rules page. Metadata only. */
let rules: { mode: 'enforce' | 'demo'; unsigned: boolean; report: { file: string; version: string | null; state: string; signedBy?: string; signedAt?: string }[] } | null = null;
/** L75: the AI mode, provider and sign-off state. No key material. */
let ai: { mode: 'off' | 'synthetic' | 'live'; provider: 'anthropic' | 'fake'; signoff: { state: string; reason?: string } } | null = null;
export function aiSettings() {
  env();
  return ai!;
}

export function clinicalRules() {
  env();
  return rules!;
}
