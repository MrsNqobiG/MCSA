import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * L909b (SvelteKit 3): Kit 3 exposes only the environment variables declared here; with no declaration,
 * the private dynamic env module is EMPTY and the app refuses to start (AGE_POLICY unset). Every variable is private and
 * read when the app STARTS (static: false), never inlined into the build, so no secret enters a bundle.
 *
 * Validation stays in ONE place, the zod schema in src/lib/server/env.ts (which also refuses to start on a bad value):
 * each entry here only passes the raw string through, and may be absent (an optional variable is checked there).
 * scripts/audit: tests/unit/env-declared.test.ts fails if the zod schema and this list drift apart.
 */
const passthrough = { public: false, static: false, schema: (value: string | undefined) => value } as const;

export const variables = defineEnvVars({
  AGE_POLICY: passthrough,
  SESSION_SECRET: passthrough,
  PG_URL_OPERATIONAL: passthrough,
  PG_URL_CLINICAL: passthrough,
  PG_URL_ANALYTICS: passthrough,
  PG_URL_AUDIT: passthrough,
  PG_URL_CHANNEL: passthrough,
  PG_URL_MONITOR: passthrough,
  CLINICAL_FIELD_KEY: passthrough,
  FIELD_KEYS: passthrough,
  FIELD_ACTIVE_KEY_ID: passthrough,
  ALLOW_LEGACY_FIELD_FORMAT: passthrough,
  CLINICAL_RULES_MODE: passthrough,
  AI_MODE: passthrough,
  AI_PROVIDER: passthrough,
  ANTHROPIC_API_KEY: passthrough,
  RATE_LIMIT_MULTIPLIER: passthrough,
  // read outside the zod schema: the production guard on RATE_LIMIT_MULTIPLIER (env.ts) and the showcase switch
  CI: passthrough,
  SHOWCASE: passthrough
});
