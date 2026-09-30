<!-- Received from the operator in session, 30 Sep 2026. Precedence: an operator message (CLAUDE.md §1 item 1), as the other operator/ addenda. Filed verbatim. It is an AUDIT PLAN: nothing in it is a build instruction unless the operator says so. Findings F-001 and F-008 were re-checked in code on 30 Sep (ledger L58). -->

# MCSA ecosystem audit — plan v3 (29 Sept 2026)
*Replaces v1–v2.2 in full.*

## Limitations first
- **No method can guarantee a 0.1% error rate.**
  - Every checkable claim is re-derived by script from the frozen source.
  - A **sample** of claims is re-derived by a separate fresh-context reviewer. That reviewer is the same kind of model, so it is independent in context only, not in capability.
  - Judgment findings are labelled as judgment.
  - Labels: **A** = reconstructed by script; **A2** = also reproduced by a fresh-context reviewer; **B** = judgment.
- **Some things can't be verified from here and need people.** These units produce a ready-to-run protocol, not a verdict:
  - real users, disabled users on their own assistive tech, native speakers;
  - clinicians, lawyers, and people from the GBV sector.
- **Two workspace limits:**
  - No shell on the operator's computer.
  - No Docker daemon here. Tests **were** re-run (U0); the container image was not built.
- **Laws and standards are cited only after being checked against a source when their unit runs.** Items flagged "confirm" came from a reviewer's memory and are **not yet** facts.
- **"Is this exhaustive?" can't be proven by self-review.** Completeness is checked three ways:
  1. against ISO/IEC 25010:2023 (see *Completeness check* below);
  2. against a stakeholder list;
  3. by an independent red-team of this plan (run once on 29 Sept, run again at the end).

## Source freeze (current)
- **Branch:** `build/st5` at `0b0dd837ab2f10305f3c3bea63bdd2fd7371da15`. `main` is at `6cd4af40…` and `build/25sep` at `e26f6ed4…`.
- **Snapshot:** 381 hashed files (manifest prefix `35858f18273fa8f4`), plus 4 `.git` ref files that aren't hashed. The test folder holds 57 files.
- **Not in the snapshot:** about 190 avatar part PNGs (needed for U20), the PNG maps, the PDFs, git history.
  - Read access to the GitHub remote could supply the git history. **Ask the operator.**
- **The database has 6 schemas, not 5:** analytics, audit, channel, clinical, monitor, operational.

## Findings already verified while checking the red-team (label A)
| ID | Finding | Evidence |
|---|---|---|
| F-001 | **Two pre-sort functions exist, and the test covers the wrong one.** The posting path uses `lexicon.js` via `posts.ts:3,24,121`. The Tier-1 test calls `triage.presort` (`crisis-spine.test.ts:43,46`), which only reads `distress.en` (`triage.ts:15–17`), and nothing in `src` calls it. **The code that runs on the crisis path is not the code the crisis-spine test exercises.** | grep, snapshot |
| F-002 | **The lexicon only works in English.** `config/lexicon.v1.json` has English phrases for 4 categories, `⟦NEEDS-SOURCE⟧` for isiXhosa and isiZulu, and no Setswana or Afrikaans keys at all. Status: `CLINICIAN-UNSIGNED`. | the file itself |
| F-003 | **121 lines** in config, docs and src carry `CLINICIAN-UNSIGNED`, `NEEDS-SOURCE` or `UNREVIEWED`. | grep count |
| F-004 | **Indaba isn't built.** No match for "indaba" or "webinar" anywhere in `src`. | grep |
| F-005 | **Sign-up takes 5.1 s (p50) and 6.6 s (p95)** during a 40-person rush, on workspace hardware. | U0 logs/08-load-2 |
| F-006 | **`npm audit`: 3 low-severity findings, all one issue:** `cookie <0.7.0` via `@sveltejs/kit` 2.70.3. | U0 logs/10 |
| F-007 | **The pre-sort misses half of crisis posts and flags most harmless ones.** `docs/demo/redteam-presort.md` (23 Sept, synthetic, `CLINICIAN-UNREVIEWED`) reports 44 of 91 positives caught. By style: plain 36/39, kasi 5/6, code-switched 3/4, and **misspelt 0/9, SMS 0/16, indirect 0/17**. It also falsely matched **15 of 19** harmless posts. *(This is the repo's own report, not re-run yet; U23 re-runs it.)* | the doc, lines 7–27 |
| F-008 | **A flagged distress post leads nowhere.** The pre-sort creates one review item and "nothing else" (`posts.ts:116,123–127`). The moderator's only action on `/review` is "Mark reviewed" (`review/+page.svelte:31–33`). No button raises a ticket, brings in a professional, reaches out or refers. The man does see a help offer. | code, moderator spec |

## The units
Status: ✓ = done. Units U21a–d count as **one** unit.

### Part I — How the system is built (mostly A)
| # | Unit | Must include |
|---|---|---|
| U0 ✓ | Build and test reproduction | Done. **Add:** a production-mode start (`CLINICAL_RULES_MODE=enforce`) to capture exactly what refuses, and runs under both `AGE_POLICY` values |
| U1 | Ontology: objects, properties, links | All 6 schemas, all 21 migrations |
| U2 | State machines | Every status, transition, timeout and fallback |
| U3 | Action register | Every write action across the 44 route files |
| U4 | Role × action permissions | Permission checks in the app **and** database grants read from the live Postgres catalogue (role × table × privilege, including the monitor's column-level grants), compared with the docs |
| U5 | Hand-offs | Inside the system **and outside it:** helplines, emergency services, NGOs and GBV shelters, hospitals. For each: is there an agreement or MOU, a warm transfer, and does the man get told what happens next. Family and worried-friend referrals included |
| U6 | Screen inventory, build vs prototype | Entry points, exits, empty/loading/error/offline states |
| U13 | Dynamic walkthrough per role | Run in both demo and production-like modes. Anything not built (e.g. Indaba) is labelled "specified, not built" |
| U7 | Traceability matrix | Decision → journey node → screen → route → test |
| U31 | **Test effectiveness** (new) | Mutation testing, or deliberately breaking the crisis-path and permission logic, to show the tests fail when they should. Includes F-001 |

### Part II — Safety, people and law (A + B)
| # | Unit | Must include |
|---|---|---|
| U23 | **Measured crisis-detection performance** (new) | Re-run the red team. Report catch rate by language (5), writing style (misspelt, SMS, indirect, code-switched) and category, as counts. Check whether the two pre-sort functions agree (F-001) |
| U16 | Clinical hazard log | Hazard → control → test → residual risk → who signs it off. Includes the release-blocker register of all 121 marker lines (F-003), including config values such as thresholds, check-in scale, retention and GBV routing |
| U24 | **GBV** (new) | Partner and victim as stakeholders; routing checks; the `gbv_own_behaviour` legal-open issue; review by the GBV sector |
| U25 | **Trust and safety: abuse of the platform** (new) | Grooming or predatory mentors, sextortion, scams, extremist recruitment, doxxing inside circles, brigading, fake accounts, ban evasion, moderator abuse. Each gets an abuse case → control → test, checked against `threat-model.md` |
| U26 | **Shared phones and coercive control** (new) | Lock-screen notifications, browser history, the installed app's name and icon, a quick-exit control, what stays on the device, session length |
| U27 | **Live checks of crisis resources** (new) | For each line: a test contact, hours, languages, cost on prepaid airtime, province coverage, how often it's re-checked, and who owns keeping it current (CLAUDE.md: numbers only from sources; no test calls to 10111 or 10177) |
| U28 | **Staffing capacity and 24/7 coverage** (new) | Roster by hour and language, time to claim, the 03:00 case, load-shedding, cost per man. Audit of `roster-sim` |
| U29 | **Clinical governance, ethics and outcomes** (new) | Who is clinically accountable; Information Officer; PAIA manual (confirm); research ethics approval for any pilot (confirm); how outcomes are measured; harm signals (dependency, contagion, delayed care); staff and moderator well-being and supervision |
| U17 | Legal and regulatory map | POPIA (s72 cross-border; special information), NHA, HPCSA guidelines (check booklet numbers against the current edition), Protected Disclosures Act, ECTA. **To confirm against source:** Mental Health Care Act 17 of 2002; Children's Act reporting (if 16–17 is enabled); Sexual Offences Act; Domestic Violence Amendment Act 2021; Cybercrimes Act 19 of 2020. Also: duty to warn, mandatory reporting, and police or court requests for data |
| U9 | Data map | 6 stores; lawful basis; retention; who sees what; **third-party services that receive data** (speech, fonts, email/SMS/push, host, backups) and whether each has a contract |
| U14 | Claims audit | Honesty report, ledger and session state checked against code and runs |
| U8 | Notification matrix | Including lock-screen exposure (links to U26) |

### Part III — Engineering quality (mostly A)
| # | Unit | Must include |
|---|---|---|
| U10 | Failure modes | Existing fault and game-day evidence, plus the gaps |
| U15 | Security and supply chain | Standard checks, **plus:** key management for `CLINICAL_FIELD_KEY` (rotation, storage, what happens if it's lost); the audit hash chain vs the right to erasure; how trustworthy the CI evidence is (`continue-on-error`, the gate step, pinned actions, the force-pushed results branch) |
| U18 | Infrastructure, deploy and recovery | Container image build and scan (needs a Docker host), non-root user, health checks, backups and restore, backup host, data kept in-country |
| U32 | **Maintainability and key-person risk** (new; ISO 25010 gap) | Modularity, testability, how easy the code is to follow, documentation; a single developer and a single host |

### Part IV — Experience, access and state of the art (A + B)
| # | Unit | Must include |
|---|---|---|
| U19 | Copy, language and names | Marker coverage; **safe-messaging standard** for suicide-related content (choose the anchor when the unit runs); **native-speaker quality** for all 5 languages; one glossary |
| U20 | UX and visual | **Real-device and browser matrix** from sourced SA market data (Samsung Internet, Opera Mini, Huawei, WhatsApp and Facebook in-app browsers, Android Go); Core Web Vitals on a low-end device profile; memory, battery and storage; F-005 |
| U21a | Accessibility, state of the art | Current WCAG version; W3C cognitive-accessibility guidance; EN 301 549; **SASL** (confirm its official status); help without speaking; low literacy per language; real assistive tech on each platform |
| U21b | AI showcases | Inventory, 2026 benchmark, governance. **Decision needed first:** browser speech input may already feed the pre-sort, so is it inside the "no AI on the crisis path" rule? Plus accuracy for SA-accented English and isiZulu |
| U21c | Engineering benchmark | e.g. OWASP ASVS, SBOM and provenance, SLOs |
| U21d | Product benchmark | Leading apps; cultural safety (masculinity norms, faith leaders and traditional healers as ways in, the grootman hierarchy); how men find the app (PWA vs Play Store or AppGallery packaging) |
| U22 | Use cases × state-of-the-art technology | Baseline plus the real device matrix; other channels to help (offline, SMS, USSD, WhatsApp, zero-rating); what happens to a help request made while offline |
| U30 | **Validation with people** (new; needs people) | Usability tests with the target men, disabled men on their own assistive tech, native speakers, and co-design. The output is a protocol plus an ethics decision |

### Part V — Close-out
| # | Unit | Must include |
|---|---|---|
| U11 | Gap register for new scope | Hilda's requirements, the navigation changes, and Revenue Strategy exposure (payments, consumer protection) |
| U12 | Prioritised gap list | Each gap gets a severity, an owner type and a go-live gate |

**Order:** U0 ✓ → U1 → U2 → U3 → U4 → U5 → U6 → U13 → U7 → U31 → U23 → U16 → U24 → U25 → U26 → U27 → U28 → U29 → U17 → U9 → U14 → U8 → U10 → U15 → U18 → U32 → U19 → U20 → U21 → U22 → U30 → U11 → U12.
**Count:** 33 units (U0–U32, with U21a–d as one). 1 done.

## Completeness check: ISO/IEC 25010:2023
- **Source:** SonarSource's summary (the ISO text itself is paywalled).
- **Discrepancy:** a second summary (arc42) lists "context coverage" instead of maintainability. I've used the SonarSource list, which matches the 2011 structure plus "safety". Medium-high confidence.

| Characteristic (sub-characteristics) | Covered by |
|---|---|
| Functional suitability (completeness, correctness, appropriateness) | U1–U7, U13, U31 |
| Performance efficiency (time, resources, capacity) | U0, U20, U28 |
| Compatibility (co-existence, interoperability) | U20, U22, U5 |
| Interaction capability (recognisability, learnability, operability, error protection, engagement, inclusivity, user assistance, self-descriptiveness) | U6, U13, U19, U20, U21a, U22, U30 |
| Reliability (faultlessness, availability, fault tolerance, recoverability) | U0, U10, U18 |
| Security (confidentiality, integrity, non-repudiation, accountability, authenticity, resistance) | U4, U9, U15, U25, U26 |
| Maintainability (modularity, reusability, analysability, modifiability, testability) | **U32 (added for this gap)**, U31 |
| Flexibility (adaptability, installability, replaceability, scalability) | U18, U21d, U22, U32 |
| Safety (operational constraint, risk identification, fail-safe, hazard warning, safe integration) | U16, U23–U29, U10 |

**Stakeholders covered:**
- the man (anonymous and identified); his partner and family; a worried friend;
- grootman; moderators (including CHW, social worker, volunteer); professionals; on-call safety staff; verifier and admin; content author and Indaba host;
- outside organisations (helplines, NGOs, hospitals, emergency services);
- regulators (Information Regulator, HPCSA); funders (TIA, institution); the operator.

## Rubric (updated)
**(a) Mechanical checks:**
- every finding cites a file:line or document section;
- counts are recomputed by script;
- every finding is tagged with its source (prototype or build);
- proposals are never cited as decisions;
- laws and standards are cited only from a fetched source;
- absence claims cite the search used.

**(b) Judgment lenses:**
- **Cohesion:** one man's problem can be followed across every role.
- **Hilda test:** a clinician can follow who does what, and what happens if they don't.
- **Safety-first:** the worst plausible failure has been considered.
- **Low-end reality:** it works on the cheapest supported phone.
- **State of the art:** it matches a sourced 2026 benchmark.

## Risk register (updated)
1. **Name-based inference** (blind-risk). Detected by requiring a code line for every claim.
2. **Prototype vs build confusion** (blind-risk). Detected by a mandatory source tag.
3. **Guards that live outside the route** (blind-risk). Detected by tracing `hooks.server.ts` and `authz.ts`.
4. **Proposals treated as decisions** (blind-risk). Detected by checking status wording.
5. **Citing laws or standards from memory** (blind-risk, added in v3). Detected by the fetch-before-cite rule.
6. **Treating demo mode as production** (blind-risk, added in v3). Detected by the U0 production-mode run.

## Change log
- **v3:** an independent red-team of v2.2 found 32 gaps and 12 plan defects. The key claims were re-verified here (F-001 to F-004; 6 schemas; 57 test files; 121 marker lines).
- **Accepted:** all 32 gaps (10 new units: U23–U32; the rest extend existing units) and all 12 defects (stale figures, the limitation contradiction, 6 stores, "every" vs "sample", the updated rubric and risk register, Palantir sources below, the HPCSA numbering check, the AI-decision framing, the unit-counting rule, Indaba unbuilt).
- **Palantir anchor sources:** palantir.com/docs/foundry/ontology/overview and palantir.com/docs/foundry/action-types/overview (fetched 29 Sept).
