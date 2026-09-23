# Every time limit in the system, and who it punishes (D1)

*Accessibility addendum v3.4, D1. Audited from the code on 23 Sep 2026. A man scanning with one switch can take minutes to do what a thumb does in seconds (E5); every limit below is judged against him. Confirmed by test: the crisis capture cannot expire and no limiter can block the help path (`tests/e2e/no-limit-on-help.spec.ts`).*

| Limit | Value | Where | Who it punishes | Warn before expiry? | Verdict |
|---|---|---|---|---|---|
| Session lifetime | 12 h, **absolute** from sign-in (`SESSION_TTL_MS`, `src/lib/server/auth.ts`, `identity.ts`; cookie `maxAge` 12 h) | every signed-in action | a man mid-task at hour 12 is signed out; his draft post is lost if unsent | **No** | **GAP** — make it sliding (extend on activity) and warn before expiry; the help path needs no session, so this never blocks help |
| Sign-up rate limit | 60 per hour per IP; malformed requests not counted | `/api/auth/signup` | many men behind one carrier-grade NAT address at once — not a slow man | n/a | keep; monitor |
| Recovery rate limit | per-handle/IP limiter on `/api/auth/recover` and the `/recover` form | recovery | a man who mistypes a code several times is slowed, **never locked out** (no lockout exists) | n/a | keep — G6: the error never implies fault ("do not match") |
| Recovery-code window | none — a code is valid until used | `identity.ts` | nobody | n/a | good |
| Sign-up step expiry | none — the join panel has no timer; consent and avatar steps wait indefinitely | host shell | nobody | n/a | good |
| CSRF token lifetime | none — origin check, no token | `hooks.server.ts` | nobody | n/a | good |
| Post / report / react / export limiters | posts and reports 30–120 per window per account; export per account | `/api/*` | a very fast poster; never a slow one | n/a | keep |
| Crisis ticket API | **no limit, no session, no timeout on the capture** | `/api/crisis/tickets` | nobody | n/a | good — proven every CI run |
| Tier-1 fallback timeout | 120 s (`config/triage.v0.json`, ⟦CLINICIAN-UNSIGNED⟧) | the sweeper | this is the man's protection, not his burden: if nobody claims, the backup is paged. It does not shorten his time to reach help | n/a | keep (H4: not the build's to change) |
| Monitor / sweeper intervals | 30 s | server | nobody | n/a | n/a |

## Confirmed by test

- 120 rapid `GET /help` from one address → 120 × 200.
- 120 rapid `POST /api/crisis/tickets` from one address → never 429 (200 with a database; 503 + help pointer without).

## Open (D1 verdicts for the operator)

1. Session: absolute 12 h → sliding with a warning. Cheap; touches `auth.ts`/`identity.ts`/`http.ts`; a Tier-1 test would assert that activity extends it and that the help path is unaffected.
2. A draft post that survives a session expiry (C5's interruptible onboarding applies to the composer too).
