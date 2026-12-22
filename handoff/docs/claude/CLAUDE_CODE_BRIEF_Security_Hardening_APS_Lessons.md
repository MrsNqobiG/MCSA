# Claude Code brief: security hardening from the Arc Privacy Sector lessons

**Repo:** `C:\Users\nqobi\Projects\MCSA`, branch `build/st5`.
**Written against:** a snapshot of commit `0b0dd837`.
**Background (read, don't re-derive):** project docs `MCSA_APS_Security_Lessons_v1.md` and `MCSA_Arc_VoiceNote_FactCheck_v1.md`.

## 0. Rules for every work package (WP)
1. **Read `CLAUDE.md` first.** Its stop points (§12) override this brief.
2. **One WP per session and one PR per WP,** in the order below. Don't start a WP until the previous one is merged and green.
3. **Re-verify every file:line before editing.** If anything doesn't match, **stop and report**; don't adapt silently.
4. **Write the tests first,** watch them fail for the right reason, then implement.
5. **No new dependencies.** Everything here uses Node's built-in `crypto` (AES-GCM, HKDF, HMAC, `randomUUID`) and existing packages. If you think you need one, stop (CLAUDE.md §12.3).
6. **Never weaken a LOCKED item** (§12.5):
   - human-gated crisis path;
   - numbers first;
   - two queues;
   - store isolation;
   - append-only, hash-chained audit log;
   - no AI on the crisis path.
7. **Never rewrite existing `audit.log` rows.** It's hash-chained, so a rewrite breaks `verify_chain()`.
8. **Never type a crisis number.** Import from `docs/extracted/crisis-lines.json`.
9. **Report at the end of each WP:**
   - REAL / STUBBED / NOT BUILT;
   - tests before and after;
   - audits passing;
   - every `⟦LAWYER⟧`, `⟦CLINICIAN-UNSIGNED⟧` and `COPY-UNREVIEWED` item added.

## Order
| WP | What | Lesson | Gate |
|---|---|---|---|
| **1** | Pseudonymise the man on health-revealing audit events (F-010) | APS L9 | Build now; the event list needs lawyer and clinician sign-off |
| **2** | Refuse known test secrets in production | Voice-note lesson 6 | Build now |
| **3** | Crypto v2: versioned envelope, key ring, per-purpose keys, associated data (new API only) | APS L1, L3, L4 | Build now |
| **4** | Move every call site to crypto v2, one module per sub-PR | L4 | Build now |
| **5** | Re-encrypt legacy rows; then disable legacy reading | L3 | Build now; the operator runs it in production |
| **6** | Test that no notification reveals a pending crisis state | Voice-note lesson 3 | Build now |
| **7** | "Official channels" page against impersonation | Voice-note lesson 7 | Build now; copy `COPY-UNREVIEWED`, contact details from the operator |
| **8** | `docs/security/limits.md`: what we don't protect against | APS L9 | Build now |
| — | Per-man keys and crypto-shredding | APS L1, L2 | **DO NOT BUILD.** Needs the lawyer's retention ruling ⟦LAWYER⟧ |
| — | Key vault and 2-of-3 recovery key | APS L5 | **DO NOT BUILD.** Needs §12.2/§12.3 approval |
| — | Post-quantum TLS | APS L6 | **Operator task** (§9), not code |

---

## WP-1: Pseudonymise the man on health-revealing audit events (F-010)

**Facts (verify):**
- `src/lib/server/triage.ts:57`: `auditEvent(opts.raisedBy ?? 'anonymous', 'ticket.created', { ticketId })`. The actor is the man's account ID.
- `src/lib/server/posts.ts:129`: `auditEvent(input.accountId, 'review.queued', …)`. The actor is the man; the event means his post entered the **distress** queue.
- `src/lib/server/checkin.ts:24` (`checkin.recorded`) and `src/lib/server/bookings.ts:26` (`booking.requested`, with `expertId` in meta) also put the man's account ID next to a health-revealing event.
- `db/migrations/0002_audit_chain.sql:57`: `mcsa_au_role` has `SELECT` on `audit.log`.
- `src/lib/server/rights.ts:51–54`: the POPIA access export finds his events with `WHERE actor = $1 …`.

**Change:**
1. **New env var `AUDIT_PSEUDONYM_KEY`:** 32 bytes hex, validated in `src/lib/server/env.ts` like `CLINICAL_FIELD_KEY`. It **must differ** from `CLINICAL_FIELD_KEY`; refuse to start if they're equal. Add it to `tools/deploy-env.mjs` (generated with `randomBytes(32)`) and to `.env.example` with a comment.
2. **New `config/audit-pseudonymise.v0.json`:**
   - `status: "LAWYER-AND-CLINICIAN-UNSIGNED"`;
   - `events: ["ticket.created", "review.queued", "checkin.recorded", "booking.requested", "booking.cancelled"]`;
   - a note that the list is a starting proposal ⟦LAWYER⟧ ⟦CLINICIAN-UNSIGNED⟧.
3. **In `audit.ts`:** when `eventType` is in that list **and** the actor isn't `'system'` or `'anonymous'`, store the actor as `'p:' + HMAC-SHA256(AUDIT_PSEUDONYM_KEY, accountId)` (hex) instead of the raw ID. Never change `meta`. Never touch existing rows.
4. **In `rights.ts`:** the access export must still find the man's own events. Compute his pseudonym server-side and query `WHERE actor = ANY($ids)` with both the raw ID and the pseudonym. His export must not lose any events (test).
5. **Re-identification for an investigation** is possible only by recomputing the HMAC for a named account. Add `tools/audit-reidentify.mjs`: it takes an account ID and a **required reason**, prints the pseudonym, and writes a `audit.reidentified` event carrying the reason. Document it in `docs/security/limits.md` (WP-8).
6. **Monitor view** (`db/migrations/0011_monitor.sql:51`, `md5(l.actor)`): **don't change it in this WP.** Pseudonymised actors are already unlinkable without the key. Add a line about the remaining risk (unsalted MD5 for staff and other actors) to `limits.md`.

**Tests:**
- For each listed event, the stored `actor` starts with `p:` and is **not** any UUID in `operational.accounts`.
- Unlisted events are unchanged.
- The same account always gets the same pseudonym, and different keys give different pseudonyms.
- The POPIA access export returns the same events as before.
- `verify_chain()` stays intact after mixed writes.
- Startup refuses an `AUDIT_PSEUDONYM_KEY` that is missing in production, malformed, or equal to `CLINICAL_FIELD_KEY`.

**Stop if:** anything would require rewriting old audit rows, or the access export can't stay complete.

---

## WP-2: Refuse known test secrets in production

**Facts (verify):** `.github/workflows/ci.yml:40–41` publishes `SESSION_SECRET: ci-session-secret-32-chars-minimum-x` and `CLINICAL_FIELD_KEY: 6a09e667…322a`. That key is public, being in the repo.

**Change:**
- In `env.ts`, when `NODE_ENV === 'production'` or `CLINICAL_RULES_MODE === 'enforce'`, **refuse to start** if any secret equals a value in a denylist file `config/known-test-secrets.v0.json`.
- The denylist holds **SHA-256 hashes** of the CI and demo secrets, not the secrets themselves. Compute the hashes once from the values in `ci.yml` (and any demo or seed secrets) and commit only the hashes. Add a test that fails if `ci.yml`'s secrets change without the denylist being updated.
- Error message: "A known test secret is configured in production. Generate real secrets with `tools/deploy-env.mjs`."

**Tests:**
- Production with the CI key → refuses to start.
- Development with the CI key → starts.
- A freshly generated key → starts.

---

## WP-3: Crypto v2 (new API only; no call sites changed)

**Facts (verify):**
- `src/lib/server/crypto.ts`: one key (`CLINICAL_FIELD_KEY`); format `iv(12)||tag(16)||ct`; **no key ID**; **no associated data** (`setAAD` absent).
- The same key encrypts **different purposes**:
  - ticket text (`triage.ts:40`);
  - check-in mood (`checkin.ts:22`);
  - expert registration number (`experts.ts:49`);
  - TOTP secret (`mfa.ts:59`);
  - short-lived MFA tokens (`mfa.ts:31`).
- `tools/seed-demo.mjs:47–49` writes the **v1** format directly.

**Design (implement exactly):**
- **Key ring:** new env var `FIELD_KEYS` of the form `"<id>:<64-hex>,<id>:<64-hex>"` (id = 1–255), plus `FIELD_ACTIVE_KEY_ID`. If `FIELD_KEYS` is unset, treat `CLINICAL_FIELD_KEY` as key id `1` (backwards compatible). Validate in `env.ts`.
- **Per-purpose subkeys:** `subkey = HKDF-SHA256(ikm = master[id], salt = "mcsa-field-v2", info = purpose)`, using `crypto.hkdfSync`.
- `purpose` is a closed enum: `crisis.ticket.content`, `clinical.checkin.mood`, `expert.registration`, `auth.totp_secret`, `auth.mfa_pending`. An unknown purpose throws.
- **Envelope v2:** `MAGIC "MCS2"(4) || keyId(1) || iv(12) || tag(16) || ct`.
- **Associated data:** `"mcsa:v2:" + purpose + ":" + rowRef` (UTF-8). `rowRef` is required, except for `auth.mfa_pending`, which uses its account ID.
- **New API:**
  - `seal(purpose, rowRef, plaintext): Buffer`
  - `open(purpose, rowRef, blob): string`
- `open` reads v2 if the magic matches **and** the tag verifies. Otherwise it **falls back to v1** (`decryptField`), but **only while `ALLOW_LEGACY_FIELD_FORMAT` is not `false`** (default true until WP-5).
  - A v1 blob can start with "MCS2" by chance, which is why it tries v2 then v1. GCM authentication makes a mis-parse fail safely.
- Keep `encryptField` and `decryptField` exported and unchanged for now; mark them `@deprecated`.

**Tests:**
- Round-trip for every purpose.
- Opening with a different `rowRef` fails; so does a different purpose.
- Moving a v2 blob between two rows fails.
- Old key ids still decrypt after the active id changes (rotation).
- v1 blobs from the existing format, and from `seed-demo.mjs`, still open while legacy is allowed, and fail once it's disallowed.
- An unknown purpose throws.
- `scripts/audit/monitor-boundary.mjs` still passes, so the monitor never imports crypto.

---

## WP-4: Move every call site to v2 (one sub-PR per bullet, in this order)
Every encrypted write needs its `rowRef` **before** the INSERT. Where the database generates the ID today, generate it in the app with `crypto.randomUUID()` and pass it into the INSERT. Behaviour must stay identical otherwise.

- **4a. Crisis tickets.** `triage.ts:40–48`: generate the ticket ID first, then `seal('crisis.ticket.content', ticketId, text)`. Read sites: `routes/expert/+page.server.ts:97`, `rights.ts:45`. **The crisis path must still fail open** (CLAUDE.md §4). Run the full `crisis-path` e2e and tier-1 tests.
- **4b. Check-ins.** `checkin.ts:21–23` (`rowRef` = the new check-in ID); read site `rights.ts:42`.
- **4c. Expert registration numbers.** `experts.ts:49` (`rowRef` = the account ID); read sites `experts.ts:121`, `rights.ts:33`.
- **4d. TOTP secret.** `mfa.ts:59` (`rowRef` = the account ID) and `mfa.ts:71`. **MFA pending token:** `mfa.ts:31,36` (`auth.mfa_pending`, `rowRef` = the account ID inside the payload).
- **4e. Seed tool.** `tools/seed-demo.mjs`: write v2 through a shared helper; don't re-implement crypto inside the tool.

**Done when:** a grep shows **no** remaining `encryptField(` calls outside `crypto.ts` and its tests.

---

## WP-5: Re-encrypt legacy rows, then switch legacy reading off
- **`tools/reencrypt-fields.mjs`:**
  - idempotent; batched (500 rows a batch);
  - for each encrypted column: open (v1 or v2 under any key), then seal with v2 under the **active** key id;
  - **dry-run by default**, with `--apply` to write;
  - logs counts only, never values;
  - writes one `fields.reencrypted` audit event per run, with counts.
- **Rotation runbook** in `docs/security/key-rotation.md`:
  1. Add a new key id to `FIELD_KEYS`.
  2. Set `FIELD_ACTIVE_KEY_ID`.
  3. Deploy.
  4. Run the tool.
  5. Verify zero rows under the old id.
  6. Remove the old key.
- **After the operator confirms production shows zero v1 rows,** set `ALLOW_LEGACY_FIELD_FORMAT=false` as the production default.

**Tests:** dry-run changes nothing; `--apply` converts every v1 row; a second run converts zero; every row still opens; the crisis-path e2e passes during and after.

**Stop:** the operator runs `--apply` in production. You don't.

---

## WP-6: No notification reveals a pending crisis state
**Facts (verify):** `src/lib/server/notifications.ts` composes lines from IDs and counts. Kinds are `'Rooms' | 'Mentions' | 'System'`.

**Tier-1 test:** after raising a ticket (every source), filing a distress item and recording a check-in, **no notification row** for that man contains:
- `crisis`, `ticket`, `help request`, `distress`, `review`, `flag`, `safe`;
- any word from `config/lexicon.v1.json`.

Add the same check to the F-008 invite/refer copy once that brief lands. Test only; no production change unless the test fails, in which case **stop and report**.

---

## WP-7: "Official channels" page (anti-impersonation)
- A public, cacheable, no-JS-required route `/official`, linked from Help and from the sign-in screen. It lists:
  - the official domain or domains;
  - the official WhatsApp discovery number;
  - the official social handles;
  - "We will **never** ask you for: money, your ID number by WhatsApp, your password or codes, or to install another app."
- **Every contact value comes from `config/official-channels.v0.json`, which the operator fills.** Leave values `null` and show "being confirmed" until they're filled. **Never invent or type a number.**
- All copy is `COPY-UNREVIEWED`, in plain voice (a trust surface, not kasi voice). Run the i18n audit: strings in all 5 languages or marked incomplete.

**Tests:**
- The page renders with JS off.
- No `tel:` or `wa.me` link appears unless the config value is set.
- The page is reachable within 2 taps from Help.

---

## WP-8: `docs/security/limits.md` ("what we don't protect against")
Write this honestly, in plain language:
- a compromised phone (malware, someone else unlocking it);
- screenshots (a PWA can't block them; see CLAUDE.md appendix 10);
- traffic timing and metadata;
- a malicious insider holding both the database and the keys;
- unsalted MD5 actor hashes in the monitor view (WP-1 note);
- legacy audit rows written before WP-1 still carry raw account IDs (the chain can't be rewritten);
- post-quantum transport not yet verified on the host;
- APS-style enclaves not used.

Link it from the security section of `README` or the docs index.

---

## Gated items: DO NOT BUILD (for the operator)
1. **Per-man keys and crypto-shredding** (APS L1, L2). Deleting a man's key would also destroy records the law may require us to **keep** (NHA, HPCSA). The lawyer and clinician must first set the retention schedule per record type ⟦LAWYER⟧ ⟦CLINICIAN⟧.
2. **Key vault and 2-of-3 recovery key** (APS L5). A paid or cloud resource (§12.2) and new dependencies (§12.3) need operator approval. Until then, store `FIELD_KEYS` and `AUDIT_PSEUDONYM_KEY` in the host's secret store **and** in the operator's password manager, as `deploy-env.mjs` already advises.
3. **Post-quantum TLS** (APS L6). Operator test from your own machine, with OpenSSL 3.5 or newer:
   `openssl s_client -connect <your-domain>:443 -groups X25519MLKEM768 -brief`
   If the handshake fails or shows a classical group, ask Fly.io or put a post-quantum-capable edge in front. That's a §12.2 decision.
4. **Branch protection** so the crisis path can't be changed without review. A GitHub setting: require a PR, passing checks and a CODEOWNERS review on `src/lib/server/triage.ts`, `src/routes/api/crisis/**`, `src/service-worker.ts`, `static/help-card.html`, `config/triage*.json` and `config/lexicon*.json`.

## Definition of done (whole brief)
WPs 1–8 are merged; all audits are green, including `two-queues`, `store-isolation`, `staff-authz`, `log-scan` and `monitor-boundary`; the tier-1, unit and e2e tests are green; and the operator has the report and the key-rotation runbook.
