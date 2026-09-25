import { env as raw } from '$env/dynamic/private';
import { z } from 'zod';
// @ts-expect-error plain JS module shared with tools/sign-clinical.mjs
import { checkClinicalRules, CLINICAL_FILES } from '../clinical-signature.js';
import lexicon from '../../../config/lexicon.v1.json';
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
  // ST3: 'enforce' refuses to start on unsigned or tampered clinical rules; 'demo' starts and says so.
  // Unset: production enforces, development and tests are demo.
  CLINICAL_RULES_MODE: z.enum(['enforce', 'demo']).optional()
});

export type Env = z.infer<typeof EnvSchema>;
let cached: Env | null = null;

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
  // ST3 (staff-trust addendum v1): the same refuse-to-start pattern as AGE_POLICY, for clinical rules
  const mode = parsed.data.CLINICAL_RULES_MODE ?? (process.env.NODE_ENV === 'production' ? 'enforce' : 'demo');
  const sets = [lexicon, triage, gbv].map((ruleSet, i) => ({ file: CLINICAL_FILES[i], ruleSet }));
  rules = checkClinicalRules(mode, sets); // throws REFUSING TO START in enforce mode unless every set is signed and intact
  cached = parsed.data;
  return cached;
}

/** ST3: the clinical-rules state for the staff banner and the (proposed) Clinical rules page. Metadata only. */
let rules: { mode: 'enforce' | 'demo'; unsigned: boolean; report: { file: string; version: string | null; state: string; signedBy?: string; signedAt?: string }[] } | null = null;
export function clinicalRules() {
  env();
  return rules!;
}
