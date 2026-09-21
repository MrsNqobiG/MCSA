# GBV addendum — G0 reconcile (read-only)

Run 21 Sep 2026 against `operator/OPERATOR_GBV_v1.md`. No code written. Every finding below was re-derived, not taken on trust. **G1 does not start until the operator answers Q1–Q5.**

## Limitations first

- The seven research PDFs in `/docs` are image-only (no text layer) and were **not searched**. If GBV material lives in them, this table does not know it.
- "VERIFIED, UX §6" in the MDR refers to a UX spec that is **not in `/docs`** (nor is the Build Plan, Visual System or Screen Design System — CLAUDE.md §1a). Nothing here can confirm what that spec says.
- Nothing in this file verifies any phone number. Numbers are quoted from documents, never supplied from memory.

## 1. The mock-up has no GBV content — CONFIRMED

Decoded the whole bundle (not just the template): the template (markup + logic script) and all five non-image resources — React, ReactDOM, Babel, the iOS frame JSX, the design-canvas runtime. Searched each for `GBV`, `gender-based`, `abuse`, `violen`, `428 428`, `domestic`: **0 matches in all six.** The crisis card has exactly six rows (`docs/extracted/crisis-lines.json`): SADAG Suicide Crisis Line, SADAG Mental Health Line, SADAG WhatsApp, LifeLine, Police ("Someone is in danger."), Ambulance. None is a GBV line.

## 2. Where GBV and the governing rules appear in `/docs`

| File | Line | Quoted | What it governs |
|---|---|---|---|
| `converted/MCSA-Master-Decision-Record.md` | 355 | "One tap surfaces validated SA crisis lines with click-to-call — SADAG … SMS 31393; GBV 0800 428 428. It works offline, on an empty balance. (VERIFIED, UX §6.)" | **The conflict (Q1).** MDR Step 11 puts a GBV line on the help path, citing a spec we do not have. CLAUDE.md §2 permits only numbers rendered in the mock-up/design system — and the mock-up has none. |
| `converted/MCSA-Master-Decision-Record.md` | 262 | "Block the harmful. Never block the hurting. … Blocking a man's disclosure of pain tells the most vulnerable user his pain is unspeakable here" | G1/G2: a GBV lexicon hit may never block a post. |
| `converted/MCSA-Master-Decision-Record.md` | 379 | "Duty-to-warn / mandatory-reporting interaction is an OPEN legal item." | G2 `gbv_own_behaviour` → `legal-OPEN` (Q3). |
| `converted/MCSA_Data-Lifecycle.md` | 113 | "Retention is OPEN (clinician + lawyer), as is the duty-to-warn / mandatory-reporting interaction." | Same; also retention of any GBV-derived ticket. |
| `converted/ManCaveSA-Master-Risk-Mitigation-Plan.md` | 70, 275, 307 | R14 "Duty-to-warn / mandatory-reporting obligations unhandled at Tier 1 … Resolve … with REC + clinician before crisis features go live"; "Duty-to-warn interaction with a Tier-1 crisis flag?" | Rated High. The risk plan says this must be resolved *before crisis features go live* — relevant to how far G2 may go in a prototype. |
| `converted/MCSA-Journey-Logic.md` | 97–109 | "IF content matches a HARMFUL/abuse pattern THEN … route to human moderation … ELSE IF … DISTRESS pattern THEN surface to human queue AND offer help — NEVER block the post" | NODE A6: the abuse ≠ distress split G2 relies on. |
| `converted/MCSA-Business-Audit.md` | 233 | "The crisis-line numbers (SADAG, GBV) are static cached data with no re-verification schedule" | Assumes a GBV number on the help button — consistent with the MDR, not with the mock-up. |
| `ManCaveSA-Loop3-Existing-Solutions.md` | 43–46, 148 | "GBV COMMAND CENTRE … VERDICT: CONFIRMED EXISTS … toll-free 0800 428 428, free USSD … \*120\*7867# … SMS 31531 … Sources: … [link to confirm]"; recommends "crisis escalation to SADAG … and the GBV Command Centre (\*120\*7867#)" | The only research source for the GBV number; its own citations are marked unconfirmed. Also: "GBV crisis — **not** male mental-health". |
| `CLAUDE.md` | §8 M6 | "abuse ≠ distress; enforcement logic never touches a distress disclosure" | G2 routing: experiencing/witness → distress queue, never enforcement. |
| `CLAUDE.md` | §2 | "Support-room membership can imply health status → never in analytics unless de-identified, never used to profile" | G3: GBV-room membership is at least as sensitive. |

`MDR Step 7` (support-room membership implies health status) and `Step 8` ("never use the word flagged, never show a tier") are cited by the addendum; Step 8's asymmetry is line 262 above. I did not find the literal words "flagged" or "never show a tier" in the converted MDR by search — ⟦NEEDS-SOURCE: exact MDR Step 8 line for the "never say flagged / never show a tier" rule⟧; I will follow the rule as the operator states it.

## 3. New finding (not in the addendum) — the card and the docs disagree on numbers

Cross-checking every number on the crisis card against every text document:

| On the card (from the mock-up) | Found in how many project docs |
|---|---|
| SADAG Suicide Crisis Line — `0800 567 567` | 4 |
| SADAG WhatsApp — `076 882 2775` | 1 (Loop3, as "Cipla WhatsApp counselling line") |
| **SADAG Mental Health Line — `0800 456 789`** | **0** |
| **LifeLine — `0861 322 322`** | **0** |
| Police `10111`, Ambulance `10177` | 0 (national emergency numbers; not discussed in the docs) |

And the docs cite numbers the card does not have: SMS `31393` (4 docs), `011 234 4837` — called "SADAG Mental Health Line" in the risk plan v1 and "office" in v2 (2 docs), Substance Abuse `0800 12 13 14` (2 docs), `0800 21 22 23` (1 doc), GBV `0800 428 428` (2 docs), SMS `31531` (1 doc).

**I am not saying any number is wrong.** I am saying two card numbers have no support anywhere in `/docs`, and the docs name a different number for the same SADAG service. This raises the stakes of the §12.4 human re-dial from a formality to a necessity, and it should cover all six card rows plus any GBV row approved under Q1.

## Operator questions — G1 waits on these

- **Q1 — GBV line on the crisis card?** If yes: the number is copied programmatically from MDR line 355, rendered with a verification-pending marker, added to the §12.4 re-dial list; card stays ≤50 KB and JS-free. If no: the card stays as mocked and Police remains the "someone is in danger" row.
- **Q2 — Which personas get a demo thread?** `experiencing` / `witness` / `own behaviour`, any combination (one short synthetic thread each, ≤4 replies, behind the demo banner).
- **Q3 — Interim handling of `gbv_own_behaviour` disclosures until the lawyer answers.** Options, with trade-offs rather than a recommendation dressed as fact:
  - **(a) Human review only, no special treatment** — queue item like any distress hit; the man sees the same plain help card. *For:* promises nothing we can't keep; no legal position taken. *Against:* the reviewer has no guidance on a disclosure that may carry reporting duties — the risk plan (R14) wants that resolved before crisis features go live.
  - **(b) Human review + an explicit "legal-OPEN — do not act beyond offering help; escalate to the operator" banner on the queue item** (what the addendum already specifies as the default). *For:* honest to reviewers; creates an audit trail of every such case for the lawyer. *Against:* still no answer on duty-to-warn; operator becomes the bottleneck.
  - **(c) Do not pre-sort this category at all in the prototype** — ship `gbv_experiencing` and `gbv_witness` only. *For:* avoids building a detector for the one category with unresolved legal weight; nothing is collected that we don't know how to handle. *Against:* a man worried about his own behaviour — arguably the conversation this platform most wants — gets no tailored routing, and the demo cannot show it.
  - **(d) Pre-sort it, but show him a plain line that what he writes may be seen by a reviewer and that the law on reporting is unsettled.** *For:* informed disclosure. *Against:* likely chills exactly the disclosure you want; wording needs the lawyer anyway — which is the thing we don't have.
- **Q4 — Room name and description.** Two options, both ⟦COPY-UNREVIEWED — needs GBV-sector review⟧:
  - **A. "At Home"** — "What's happening behind your door. Being hurt, seeing it, or scared of what you might do. Talk here; nobody's judged for asking."
  - **B. "Safe Hands"** — "For men dealing with violence at home — on any side of it. Believed first. Help is always one tap away."
  (Option A avoids the word "violence" in the room list, which lowers the barrier to entering but is less findable; B is explicit and findable but announces the topic to anyone glancing at his phone.)
- **Q5 — Under `INCLUDE_16_17`, may 16–17 accounts see or join this room?** Moot today (`AGE_POLICY = 18_PLUS`), but the room's config needs the answer recorded so widening the policy later cannot silently expose it.

One proposal awaiting approval under G3 [CC-DECIDES → APPROVAL] — **stickers in this room:** allow only the `I hear you`, `I'm with you`, `Respect`, `Stay standing` and `Thinking of you` categories; disallow `Celebrate` and `Light`. A banter sticker landing on a disclosure is the failure to design out. (Category names are the mock-up's own, from `docs/extracted/seed-data.json`.)
