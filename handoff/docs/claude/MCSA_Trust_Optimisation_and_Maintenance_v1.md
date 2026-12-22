# MCSA — Trust: optimisation and maintenance

**v1 · 23 September 2026.** For men using MCSA, the professionals who answer them, and the moderators who keep the rooms safe.

**Limitations first.** This document is grounded in the build ledger (L1–L28), the code as read on 22–23 September, and the project documents. "Verified" means proven by an automated test or by reading the code, not by use with real people: the app has had no users yet. Legal readings are reasoned, not legal advice. The trust metrics proposed in §5 have not been measured, because there is nothing yet to measure.

---

## 1. What trust means here

A man will not disclose to a system he doesn't trust. A professional will not take a shift on one. Trust is not a feeling the product creates with tone or design. It is the gap between **what the app promises** and **what the app provably does** — and the whole job of this document is to keep that gap at zero, and visible when it isn't.

Three working principles follow:

1. **Every promise is backed.** Any sentence in the app that promises something to a person — who sees his words, how long they're kept, what happens when he taps — points to the test, audit or rule that makes it true. A promise with nothing behind it is *trust debt*, recorded and scheduled like any other defect.
2. **Say less than you do.** The app's copy should describe what the system guarantees today, never what is planned. Plans go in documents; promises go in the app.
3. **Failures are told, not discovered.** When something breaks, the people affected hear it from the system first — staff through the status strip, men through the help path's own fallback messages, the Regulator and affected people through the POPIA s22 process.

## 2. The promise register

The core maintenance tool. One row for every promise the app makes to a person, in the exact words shown.

| Promise (where it appears) | Backed by | Status |
|---|---|---|
| The help numbers work with no account, no data and no server — the crisis card and help path | Card is 5.6 KB with zero scripts (L20); it loads with the server process killed, verified in a browser on the development machine (L9), and with the network cut, verified in CI (L10); ≤3 taps from every screen is tested in CI on all 37 design screens and both native pages (L13) | **Backed** |
| Posting is never blocked by the safety check | Tier-1 test: the distress pre-sort never blocks a post (L10) | **Backed** |
| A GBV disclosure reaches a person, not an algorithm, and nobody is contacted automatically | Exactly one human-review item per disclosure; the database refuses any automated action on it; no outbound call exists in the codebase (L16) | **Backed** |
| His consent is recorded in the exact words he saw, and withdrawing it takes effect immediately | Consent records store verbatim wording with a content fingerprint; withdrawal refuses the health path at once (Tier-1 tests, L14) | **Backed** |
| He can see and delete his data | Access and deletion endpoints under POPIA s23 and s24 (L17) | **Backed** — a round-trip audit is still outstanding |
| The monitoring never reads his words | The monitor's database role cannot read content columns; a build check fails if its code even names them (L23) | **Backed** |
| Demo content is labelled | DEMO DATA marker on every screen with seeded content (L16) | **Backed** |
| "Your handle, never your name" — composer visibility | Design copy; pseudonymous accounts with no real name collected (L14) | **Backed** by the account model — no dedicated test yet |
| A2 consent screen: data kept "12 months" | Retention is an open item for the clinician and lawyer in the project's own documents | **Conflict — trust debt** |
| A2 consent screen: "hosting is in South Africa" | True only once the app is deployed to a South African region; nothing is deployed yet | **Unbacked until deployment** |
| E2: credentials "reviewed by hand within five days, then deleted" | Project documents say credentials are kept "for accountability", duration unspecified | **Conflict — trust debt** |
| E3: "Your name and registration stay off the profile" | Specified in the staff-trust addendum (SC5); not yet tested | **Unbacked until built** |
| E1: "A person reads this, not a model" | Human verification is the design; the expert sign-up path is not yet built | **Unbacked until built** |
| The crisis numbers are correct | Web-checked 18 Sept for four of seven; **none dialled**; 10111 and 10177 have no primary source | **Open — the most important row** |

**Rules for the register:**
- A new promise may not ship without a row, and a row may not read **Backed** without a named test, audit or code path.
- A **Conflict** row blocks any public launch until resolved — either the words change or the system does.
- The register is reviewed whenever copy changes, and at every release.
- *Future build item:* an audit that fails when on-screen copy containing a promise has no register row. It is not in any addendum yet.

A precedent worth keeping: the mock-up's routing card told men "Nobody was notified." Once the distress phrases were wired to a human queue, that stopped being true — and the sentence was removed rather than left standing (L17). That is the register working before it existed.

## 3. Trust for each role

**Men.** Trust rests on four things he can experience directly: the help path works when nothing else does; nothing he writes is read by a machine that decides about him; his consent is specific and reversible; and he can take his data back. Open items that affect him directly: the undialled numbers; the consent screen's retention and hosting claims; and the consequence of declining the crisis-features consent — declining it currently means a GBV disclosure creates no human-review item (L16, decision 1). If that stays, the consent wording must tell him so plainly. A man should never learn after the fact that a choice he made meant nobody would see his words.

**Professionals.** Trust rests on protection, transparency and clinical ownership. That means:
- a notice that tells them exactly what is recorded about them;
- a page showing every detector that watches staff behaviour;
- a read-only view of their own audit record;
- clinical rules visibly signed by a clinician;
- a status strip that tells them first when something is degraded;
- claims that cannot strand a man if their connection drops;
- practice shifts before real ones.
All of this is specified in `OPERATOR_STAFF_TRUST_v1.md` and none of it is built yet. **The largest open item is not code:** a lawyer-reviewed written protocol on mandatory reporting and duty to warn. No registered professional should take a real shift before it exists.

**Moderators.** The same as professionals, plus two of their own: exposure limits on distressing content, and a review queue that offers no enforcement actions on distress disclosures — already true for the distress queue (L16). Moderators have no onboarding or notice screens in the design yet.

## 4. Maintenance — the recurring work that keeps promises true

| Cadence | Task | Owner | Source |
|---|---|---|---|
| Before every release | Re-verify the crisis numbers; walk the promise register; run every audit; confirm no unsigned clinical config reaches production | Operator + build | Data-Lifecycle ("monthly + pre-release"); staff-trust ST3 |
| Monthly | Dial every crisis number and update its checked date; game day (server down, database down, roster empty, load-shedding) | Operator | Data-Lifecycle; resilience addendum GD |
| Monthly | Review every alert, including false alarms; any threshold change is logged with its effect on both miss and false-alarm rates | Operator | Showcase and resilience addenda |
| Quarterly | Restore drill from backup; re-read the incident runbook | Operator | Business Audit, resilience section |
| Every six months | OWASP SAMM review and CIS CSAT re-run | Operator | Risk Mitigation Plan v2 |
| On every copy change | Promise-register review; changed consent wording creates a new version, and staff notices require re-acknowledgement | Build | Consent mechanism (L14); staff-trust SC4 |
| On every clinical change | New signed version; staff see what changed | Clinician | Staff-trust ST3 |
| Continuous | Directory re-verification, ordered by where numbers actually go stale | Verifiers | Resilience addendum DV |

**One maintenance hazard specific to this build:** the crisis card is cached on each phone, service-worker first — that is what makes it work offline. It also means a corrected number reaches a phone only when that phone next connects and the service worker updates. So when a number changes:
- publish the correction immediately;
- make sure the card's version changes, so every phone re-caches it;
- keep the card's "checked on" date visible, so a man on an old copy can see its age;
- confirm in CI that the new card replaces the old one in the cache.
A wrong number cached on a phone is the one trust failure that can outlive its fix.

## 5. Measuring trust without watching people

Trust must never be measured through engagement, time in app, or anything that profiles a man — those are ruled out by the Master Decision Record, and optimising them would betray the trust being measured. Use signals the system already produces or that people give deliberately, aggregated and de-identified:

- **Promise-register coverage:** promises backed, out of promises made. A count, not a percentage.
- **Crisis-number freshness:** days since each number was last dialled.
- **Time to claim a Tier-1 ticket,** and fallbacks fired — already measured by the monitor, from metadata only.
- **Rights requests:** access and deletion requests received, and the time to fulfil each.
- **Consent withdrawals,** by purpose, in aggregate — a rising count for one purpose says its wording or its value isn't landing.
- **The directory's "did this help?" signal,** trust-weighted, with crisis-tier entries flagged for human review only (Build Plan 2.4).
- **Reports and complaints,** from members and from staff, with the outcome of each.
- **Staff:** notice acknowledgements current; practice shifts completed before first real shift; unsigned clinical rules in production (target: none, enforced by the production gate).

Below thirty of anything, report the count and say it is too small for a rate.

## 6. When trust breaks

| Break | First response | Who decides | Then |
|---|---|---|---|
| A crisis number is wrong | **No fast path exists today, by design.** The override route deliberately cannot change a number — an audit refuses it (L20) — so a number is corrected only at its source, the design's crisis data, from a dialled value, then regenerated. Write that procedure down now, and decide whether a wrong row may be withdrawn immediately while the correction is verified | Operator | Re-cache every phone (§4); record in the ledger with a guard (resilience RT) |
| Suspected data breach | Evidence pack assembled and the s22 clock started automatically (resilience AD6, specified) | Operator decides whether it is a breach; notifies the Information Regulator and affected people | Post-incident review; guard added |
| An outage | Help path keeps working from the phone; staff status strip shows degradation (staff-trust ST4, specified) | — | Game-day scenario added if the failure was new |
| A claimed ticket stalls | **Currently nothing:** a claimed ticket never expires (staff-trust addendum, "What was measured"). After staff-trust ST5, the claim lapses and the ticket returns to the queue | Clinician sets the lease | Recorded in the submission's known limitations now |
| A promise is found false | Change the words or the system the same day; never leave it standing | Operator | Register row updated; precedent: "Nobody was notified" (L17) |

## 7. Open items, in the order they matter

1. Dial the seven crisis numbers; source 10111 and 10177 from official pages rather than test calls.
2. Resolve the three copy conflicts: A2's "12 months", A2's "hosting is in South Africa", E2's "then deleted".
3. Decide whether declining crisis-features consent should still allow human review of GBV disclosures — and if not, say so plainly in the consent wording.
4. Commission the professionals' legal protocol.
5. Name a clinician to sign the clinical rules.
6. Build the staff-trust addendum, starting with claim leases.
7. Write the emergency procedure for correcting a wrong crisis number (§6), since the safety guard blocks any quick fix.
8. Add the promise-register audit.

---

*Certificate strength:* the register's **Backed** rows are verified by tests and code in the build ledger. The **Conflict** and **Unbacked** rows are read directly from the design's copy and the project documents. The cadences are drawn from the project's own documents where cited; everything else here is design judgment, reviewed once, and not externally judged.
