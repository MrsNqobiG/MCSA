import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * L722 (SvelteKit 3): Kit 3 exposes ONLY the variables declared here, through `$app/env/private`; an undeclared
 * variable reads as absent. Every one is private (never sent to a browser) and dynamic (read when the server
 * starts, never inlined into the build, so no secret lands in a bundle).
 *
 * The schema here only passes the value through. The checks, and the refusal to start without AGE_POLICY,
 * stay in ONE place: `src/lib/server/env.ts` (CLAUDE.md §4: validated at startup; Gate 0.6).
 * A variable read through `$app/env/private` that is not listed here is a build-time type error.
 */
const optional = { schema: (value: string | undefined) => value };

export const variables = defineEnvVars({
  AGE_POLICY: optional,
  SESSION_SECRET: optional,
  PG_URL_OPERATIONAL: optional,
  PG_URL_CLINICAL: optional,
  PG_URL_ANALYTICS: optional,
  PG_URL_AUDIT: optional,
  PG_URL_CHANNEL: optional,
  PG_URL_MONITOR: optional,
  CLINICAL_FIELD_KEY: optional,
  FIELD_KEYS: optional,
  FIELD_ACTIVE_KEY_ID: optional,
  ALLOW_LEGACY_FIELD_FORMAT: optional,
  CLINICAL_RULES_MODE: optional,
  AI_MODE: optional,
  AI_PROVIDER: optional,
  ANTHROPIC_API_KEY: optional,
  RATE_LIMIT_MULTIPLIER: optional,
  ALERT_SENDER: optional,
  STUCK_ALERT_MAIN: optional,
  STUCK_ALERT_BACKUP: optional,
  VAPID_PUBLIC_KEY: optional,
  VAPID_PRIVATE_KEY: optional,
  VAPID_SUBJECT: optional,
  SMS_SENDER: optional,
  WINSMS_API_KEY: optional,
  CI: optional,
  SHOWCASE: optional
});
