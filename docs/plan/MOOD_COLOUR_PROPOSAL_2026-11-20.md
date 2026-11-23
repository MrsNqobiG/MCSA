# Mood colour shown to others, opt-in: design proposal (session C, 20 Nov 2026; §12.5 stop, for the operator and WS6)

**APPROVED: option C (operator, asked directly, 20 Nov ~22:56: "Approve option C"). Clinician sign-off on bands still open.**

**Decision already made (operator, 20 Nov, asked directly: "Yes, build them"):** a man may choose to show his check-in colour to other men, per room; never colour alone, always with a word or face. **Not yet decided: how**, because every obvious way bends a LOCKED rule. No code is written until the operator approves an option below.

## What the rules say (sources)
- **Data-Lifecycle, data type 4 (mood / daily check-in):** health / special information (s26), "among the most protected data we hold"; clinical store, field-level AES-256-GCM; "we do not track mood trajectories"; a single declared value, routed by rule; never in analytics unless de-identified.
- **CLAUDE.md §2 (LOCKED):** four stores, with mood in the clinical store; decryption gated, rate-limited and logged; bulk decryption trips an alert. **WS6's decrypt guard (`src/lib/server/decrypt-guard.ts`, L352):** "One field at a time is care. Many at once is something else."
- **Master Decision Record:** the man's *own* avatar background is mood-coloured by the daily check-in. Showing it to *others* is new.
- **Appendix #3:** colour-only meaning is not allowed; a word or face must go with it.

## Options
| | How | Rule it bends | Verdict |
|---|---|---|---|
| A | Decrypt each opted-in member's latest check-in on every room view | Bulk decryption by the system on ordinary page views: exactly what the decrypt guard exists to stop | No |
| B | Copy the mood next to his handle in the operational store | Puts health data in the operational store (four-store rule) | No |
| **C (recommended)** | **A separate, consented "shared ring" he publishes**, kept in the clinical store, holding a coarse band and nothing else | Shows other men something from the clinical store, but only what he chose to publish, with a consent record | **Yes, with the rules below** |
| D | Show nothing to others; colour stays on his own avatar only | None | The fallback if C is refused |

## Option C, in detail
1. **Consent first.** The first time he turns "Show my check-in colour here" on (A18; off by default since L607), he sees one plain sentence and agrees. That records a special-information consent with its wording version, following the Fireside-join precedent (`consent-wording.ts`, `/api/consent`). Turning it off in his last room records the withdrawal and deletes what he published (s11(2)(b)).
2. **What is published.** On a check-in, if he has the switch on in any room, the server writes ONE row to `clinical.shared_rings (account_ref, band, set_at, expires_at)`. `band` is a coarse label, not his check-in. His check-in itself stays sealed and untouched.
3. **Which check-in counts.** Today's latest only. It expires at midnight (South African time). Nothing earlier and no history, so no trajectory.
4. **Is "Heavy" ever shown to other men?** A clinician decides (⟦CLINICIAN-UNSIGNED⟧). **Default: no.** A heavy check-in shows a plain ring (no colour), because his heavy check-in already reaches a human through the existing rule, and broadcasting acute distress to peers is a clinical question.
5. **How others see it.** On posts and members in a room where he has it on: a ring colour **plus** the band's word or face (the A9 faces). The view-model field is `ring: { color, word }`, which the redesign session draws, since it owns the converter. Rooms where he has it off show the plain ring, as today.
6. **Reading it.** One query per room view, `ringsFor(roomId)`, returns bands for members who have the switch on in that room and published today. No decryption: `band` is published by consent and stored as a plain enum. It is still in the clinical store, read by the clinical role, and joined in app code with the operational membership and prefs, as `/api/me` already does with two pools. Never in analytics, never used to profile (MDR on room membership and health status).
7. **Audit.** `ring.published` and `ring.withdrawn`, with ids only (no band), as the audit rules require.
8. **Words that change at launch.** L607's line "Other men do not see anyone's colour yet…" becomes false. It changes in the same loop (class A wording).
9. **Retention.** As for check-ins, which is OPEN for the clinician and lawyer. Expiring at midnight already bounds it to one day.

## What it needs from people
- **The operator:** approve C (or choose D).
- **WS6 (security):** reviewed 20 Nov; see the WS6 section below (the band is sealed).
- **A clinician:** the band labels, and whether Heavy is ever shown (default no).
- **The redesign session:** draw `ring: { color, word }`.

## Build order once approved
Migration (`clinical.shared_rings`, plus a consent purpose) → Tier-1 first (consent before publish; withdrawal deletes; expiry; Heavy never shown by default; no ring in a room where it's off; never readable for a sensitive room or a Fireside unless he's a member, just as for posts) → the server function and route → `wire.js` → the redesign session draws it → e2e.

## WS6 (security) review, 20 Nov: folded in; these points change option C
- **Seal the band too (replaces point 6's "plain enum").** A plaintext health band would break the LOCKED field-level AES-256-GCM rule for the clinical store. The band is sealed under its own field purpose (`shared_ring`). `ringsFor` opens only that room's rows, which is a system render to a consenting audience, not a staff read. A database dump then never shows who is struggling. It never decrypts check-ins.
- **No inference leak (Tier-1).** No viewer ever sees anyone's switch state. A hidden band (Heavy by default) renders exactly like "switch off" and "no check-in today". Tier-1 test: the view model for each of the three cases is byte-identical.
- **`ringsFor(roomId)` takes the room id only.** It finds the members on the server (membership plus prefs), never from refs the caller sends. Only today's rows (`expires_at > now()`). It is never used in staff or admin views or in analytics.
- **Grants:** the clinical role gets DELETE on `shared_rings` only (withdrawal and the expiry sweep). No FK to operational. Run `store-isolation` after the migration.
- **Audit:** `ring.published` and `ring.withdrawn`, ids only. Nothing per view.
- **Clinician (added):** besides Heavy, is any other band (e.g. "struggling") itself a distress signal that should also stay hidden?
