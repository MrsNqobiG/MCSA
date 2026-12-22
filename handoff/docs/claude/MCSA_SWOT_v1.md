# MCSA: SWOT against existing solutions, and how to become undeniably better (v1, 4 Oct 2026)

## Limitations
- **Competitor facts are their own public claims** (sources in `MCSA_Competing_Technologies_v1.md`).
- Where I write "not seen", I mean **not seen in their public material**. It is **not** a claim that they lack the feature.
- MCSA facts come from the repo copy of 4 Oct and HONESTY_REPORT.
- Ratings and advice are judgement: they passed self-review and were not externally judged.

## Side by side (✅ shown publicly / built · 📐 designed, not built · ❔ not seen or unknown)
| Capability | MCSA | Vula | CareConnect HIE | WhatsUpDoctor | WhatsApp |
|---|---|---|---|---|---|
| Scale today | ❌ no users; not deployed | ✅ "3 million+" referrals, "2.5k+" facilities | ✅ six founding hospital groups and schemes | ✅ "2,000+ patients… every month" | ✅ universal |
| Man-facing front door (community, then help) | ✅ built | ❔ | ❔ | ✅ consults | — |
| Crisis help with no data, no JS, no server | ✅ 5.6 KB card, proven with the server killed | ❔ | ❔ | ❔ | — |
| Human-gated crisis referral | ✅ built (numbers **undialled**) | ❔ | ❔ | ❔ | — |
| Pseudonymous for the man | ✅ built | ❔ | ❔ (identified, consent-based) | ❔ | — |
| Pro↔pro referral and chat | 📐 | ✅ | ✅ (records exchange) | ❔ | ✅ (non-compliant use) |
| Consent receipts the man can see | 📐 | ❔ | ✅ consent, revocable | ❔ | — |
| Sealed sender / metadata hiding | 📐 | ❔ | ❔ | ❔ | ❔ |
| Store isolation proven against a real database | ✅ | ❔ | ❔ | ❔ | — |
| Hash-chained audit, witnessed checkpoints | ✅ chain / 📐 witness | ❔ | ❔ | ❔ | — |
| FHIR / national conformity | 📐 | ❔ | ❔ | ❔ | — |

## SWOT
**Strengths (built and evidenced):**
- an offline, zero-JS crisis card (5.6 KB of a 50 KB budget) that works with the server killed;
- human-gated Tier-1 referral, with first-to-claim and a timeout fallback;
- store isolation proven against real Postgres;
- a hash-chained, append-only audit log;
- versioned consent wording per man;
- five-browser CI, a formal model (Alloy), STPA, an ASVS map, mutation testing;
- an honesty report;
- built for men outside medical schemes, on prepaid data.

**Weaknesses:**
- not deployed, and **no real user** yet;
- **none of the 7 crisis numbers dialled**;
- **no clinician sign-off**;
- one builder, no named team;
- the Rail, consent layer and Terminal are **designed, not built**;
- only 5 translatable strings;
- the human-ops cost (24/7) is unmodelled;
- the s4.7 entry risk.

**Opportunities:**
- **independent practices** (mental health plus GPs), apparently outside CareConnect's hospital-admissions focus *(unverified)*;
- the **NDoH FHIR-based national system** and NHI: plug in and pass conformity;
- WhatsApp-default clinicians who need a compliant, equally easy tool;
- the men's mental-health gap: unemployed, uninsured, township and rural men;
- the GBV priority;
- the MedTech challenge and the TIA pre-seed;
- the CPUT research partnership.

**Threats:**
- Vula's scale and network effects;
- CareConnect's backers;
- **WhatsApp convenience** (the Hospify lesson);
- SAHPRA classification if we overclaim "triage" or "decision support";
- HPCSA referral and touting rules;
- s4.7 disqualification;
- key-person risk;
- funding gaps;
- agentic and flood attacks on the crisis queue;
- due diligence catching an overclaim.

## How to become *undeniably* better (judgement)
**"Undeniable" means proven by others and measured against the alternatives, not described by us.**
1. **Measure against WhatsApp and Vula on the same task:**
   - taps and seconds to send a referral;
   - works with zero data balance (yes/no);
   - time to a human in a crisis.
   
   Publish the method and the result.
2. **Get outside proof:**
   - pen test;
   - accessibility audit;
   - clinician sign-off;
   - the outside witness co-signing the ledger;
   - NDoH conformity assessment.
   
   Each one turns a claim into a fact a judge can't dispute.
3. **Make privacy verifiable by the man himself:** receipts he can see ("who saw what, when"), checkable against the witnessed ledger.
4. **Show a working network, not a design:** 5–10 pilot practices actually referring through MCSA.
5. **Prove "works on any phone":** a recorded run on a low-end Android with data off.
6. **Say less, prove more:** every claim in the deck links to evidence: a test, an audit or a pilot number.

## The Rail as the tip of the iceberg in the app (proposal)
The man and the pro see the Rail through features the demo set already contains, plus one small addition:
- **"Where's my referral?"**: a train-style tracker (sent → received → booked → seen). Q90, already approved.
- **Receipts:** "Dr X saw your summary, 12 Oct, for your care". P2-04.
- **Consent tickets:** "You allowed… until…". P2-02.
- **"Sealed" marks** on care messages, and "will send when you're connected" (the offline queue exists for consent and check-in).
- **The F-011 ticket thread** through the single transport module (proposed R10).
