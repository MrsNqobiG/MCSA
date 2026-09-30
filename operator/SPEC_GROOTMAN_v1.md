<!-- Received from the operator in session, 30 Sep 2026. Precedence: an operator message (CLAUDE.md §1 item 1). Filed verbatim. The message delivered this document in two parts (the title, scope and limitations first; the rest after the moderator spec); it is reassembled here in document order with no words changed. STATUS: a SKELETON spec and build brief — nothing in it is approved for build unless the operator says so; the bigbro/mentorship build remains behind CLAUDE.md §12.6. Its AI unit (G12) is design-only until a written operator addendum amends the locked no-model rule (CLAUDE.md §2, §12.5; operator decision 30 Sep). -->

# MCSA — the grootman's experience: spec and build brief (v1, SKELETON, 29 Sept 2026)
**Scope (operator, 29 Sept):**
- **Device:** phone-first.
- **Matching:** a **coordinator suggests, the man agrees** (yes / no / ask for someone else).
- **Contact:** **in-app messages, in-app voice calls and group sessions**. In-person meetups were not chosen, so they are **out of scope**.
- **AI:** **admin-only AI that the grootman signs off, plus accessibility AI**.
- **Deliverable:** this spec plus a Claude Code build brief.

## Limitations first
- **The peer-mentoring standards found are US-based** (SAMHSA, N.A.P.S./iNAPS) or **youth-focused** (MENTOR 5th ed.). **No SA peer-mentor standard was found.** They're used as benchmarks, not law.
- **Screening law isn't confirmed.** Whether police clearance or other register checks apply to adult peer mentors of men with mental-health needs is **[LAWYER]**, and nothing here asserts it.
- **No real grootman or mentee has reviewed this** (U30).
- Not legal or clinical advice.

## ⚠ Conflict found while building this skeleton (A, from the Decision Record)
The Master Decision Record, Step 15 (`docs/converted/MCSA-Master-Decision-Record.md:507,510`), says of mentor conversations:
- "Mentor–mentee pairing; whatever a man shares with his big brother. **No AI processing of any of it.**"
- "Mentor conversations are **not mined for research or ranking**."

**Consequence:** the admin-only AI chosen today (G12) may work **only from metadata**: dates, reminders, schedules, check-in timing. It must **not read mentor conversation content**, unless you formally change that locked line.
- My earlier question offered "conversation tips" as one of the AI tasks. **That would break this line, so I've removed it** pending your decision.

## What exists today (A, from code)
- **No grootman role.** Account roles are `member`, `expert`, `moderator`, `admin` (`0003_operational_core.sql:9`).
- **Screen A25 "My grootman"** is a static mock-up (`docs/extracted/screens/A25-my-grootman.html`). It has one hard-coded mentor, "James … Soweto · 14 years sober · father of three", and says "James is supervised by the mentor team. If it's ever not working, ask for someone else — no explanation needed."
- **Proposal waiting for your approval:** `docs/proposals/bigbro-mentorship.md` (CLAUDE.md §12.6 stop point). It covers:
  - a grootman is a vouched member with a `mentor_status` flag (none / applied / active / paused), set only by the mentor team;
  - **no privileges** (no queue, clinical record or ticket);
  - human matching with a **cap of 3 mentees**;
  - the thread is opened by the system on the mentee's behalf;
  - supervision reads are logged with a reason, and the mentee is told;
  - one-tap ending by either side;
  - a crisis always goes to A7 (the numbers first, plus a consented Tier-1 ticket).
- **Messaging rules in the build:**
  - staff never start a conversation ("an expert or moderator never initiates", `dm.ts:68–70`);
  - unlock rules and limits: 2 posts, 1 room, 5 new threads a day, 40 messages an hour, 2,000 characters (`config/dm.v0.json`, OPERATOR-UNSIGNED).
- **Bookings are for verified experts only** (`bookings.ts:18`). A grootman "Thursday works" meeting needs that query widened.

## Benchmarks (A, sourced)
- **SAMHSA "Core Competencies for Peer Workers"** (last updated Feb 2026, verified). 12 categories, including "Helps peers to manage crises", "Links to resources, services, and supports", and "Shares lived experiences of recovery".
- **SAMHSA model certification standards** (2023): **40–60 training hours**, a peer-led code of ethics, and background checks done by the hiring organisation. *(From a research agent; not re-fetched by me.)*
- **N.A.P.S./iNAPS practice guidelines** (Oct 2019): peer support is voluntary, mutual, shares power equally, transparent, and led by the person. *(Research agent.)*
- **MENTOR "Elements of Effective Practice" 5th ed.** (Jan 2025, youth-focused): recruitment → screening → training → matching → monitoring → **closure**. *(Research agent.)*
- **Samaritans staff well-being** and **POPIA s71** (both used in the moderator spec).

---

## Phase 0 — Diagnostic
- **D1:** A for build facts and sources; B for relationship quality and safety culture.
- **D2:** 15 journeys (G1–G15) plus 4 cross-cutting units, **19 units**.
- **D3:**
  - Local: each journey.
  - Global: the grootman is **never on the crisis path and never a professional**; one object model with men, moderators and pros.
- **D4 silent failures:**
  - AI reading mentor content, against Decision Record line 507 (**blind-risk**).
  - A grootman carrying a crisis alone (**blind-risk**).
  - Grooming or exploitation through the mentor relationship (**blind-risk**; benchmark register U25).
  - A grootman being treated as staff with access to data.
- **D5 anchors:** the bigbro proposal; A25; SAMHSA's competencies; MENTOR's lifecycle.
- **Task class: C.**

## Phase 1 — Units
| # | Journey | Local criteria |
|---|---|---|
| G1 | **Apply** | Who can apply (a member active for a while, with lived experience; the threshold is **[OPERATOR]**); motivation; languages and area; nothing clinical asked |
| G2 | **Screening** | ID; references or vouching; interview by the mentor team; background checks **[LAWYER]**; decision with a note (the `verification_decisions` pattern) |
| G3 | **Training** | About 40–60 hours as the benchmark (SAMHSA), adapted: boundaries; recognising distress and handing it on; safe messaging; GBV awareness; POPIA basics; the platform rules. **Completion tracked; no mentee until finished.** Downloadable, low-data modules (Better Man) |
| G4 | **Written agreement** | Code of conduct built on the iNAPS values; what the system logs and who can read it (SC1-style notice); signed in the app |
| G5 | **Matching** | Coordinator suggests (language, area, shared experience); **the man agrees, declines or asks for another** with no reason needed; cap of 3 (proposal); nothing about why the man asked is shown to the grootman |
| G6 | **Grootman home** (phone) | Mentees; next check-ins; reminders; supervisor contact; help first; a status line |
| G7 | **Staying in touch** | In-app messages (thread opened on the mentee's behalf; existing DM limits); **in-app voice calls** (shared WebRTC infrastructure with the pros, P7; no phone numbers exchanged; **not recorded or transcribed**, per Decision Record line 507); scheduling ("Thursday works") |
| G8 | **Group sessions** | Grootman-led sessions inside inner circles, with a moderator able to join; group safety rules; no one-to-one follow-up outside the pairing rules |
| G9 | **Crisis and hand-off** | "If he sounds in danger, tap Talk to someone" (proposal wording, `COPY-UNREVIEWED`) → A7: numbers first, consented Tier-1 ticket. The grootman is told what happened; a debrief is offered. **Never carries it alone** |
| G10 | **Supervision** | Regular supervision check-ins; logged, justified reads of threads, with the mentee told; a supervisor-to-grootman ratio **[OPERATOR]** |
| G11 | **Well-being and boundaries** | Breaks; peer support among grootmen; counselling access (Samaritans); limits on messaging hours |
| G12 | **AI helper** (admin-only + accessibility) | Drafts of reminders, scheduling and check-in nudges **from metadata only**; he approves each one; read-aloud and speech input. **Never reads conversation content** (Decision Record line 507) or distress items; code-isolation test |
| G13 | **Recognition** | The peer-voted "Big Brother" award (Decision Record line 297); positive signals only |
| G14 | **Ending, pausing, rematching** | One tap from either side; a closure step (MENTOR); a pause is silent to the mentee apart from "taking a break; the mentor team will match you again" (proposal) |
| G15 | **Reports and removal** | A man reports his grootman from the thread → reports queue → **immediate pause** while a person reviews; outcome recorded; the man is told (Santa Clara notice) |
| X1 | Accessibility | WCAG 2.2 AA; grootmen may be disabled too; accessibility AI |
| X2 | Low data and offline | Phone-first; training downloadable; messages sent when back online; **a crisis hand-off is never shown as sent while offline** (register §10) |
| X3 | Notifications | No content on the lock screen (shared phones) |
| X4 | Build brief | Stop points (CLAUDE.md §12.6 proposal approval; §12.3 dependencies), tests, what must not change |

## Rubric
**(a) Mechanical:**
- every build fact has a file:line and every rule a source;
- no grootman path touches clinical data or tickets;
- no AI input from conversation content;
- matching always has a human with a note;
- a report pauses the pairing at once;
- the crisis hand-off follows A7.

**(b) Judgment lenses:**
- **Brotherhood:** it feels like an older brother, not a service.
- **Safe for both:** the man is protected from exploitation, and the grootman from carrying too much.
- **Low-end reality.**
- **Panel lens:** a human-led, supervised, evidence-benchmarked peer model.

## Risk register
1. **AI reads mentor content** (blind-risk). An input-schema test: G12 receives only metadata fields.
2. **Grootman carries a crisis alone** (blind-risk). A test: any "Talk to someone" in a mentor thread produces the A7 flow and a supervisor notice.
3. **Grooming or exploitation** (blind-risk). Rate limits, supervision, one-tap exit, immediate pause on report, the U25 abuse cases.
4. **Grootman treated as staff.** A test: a grootman session gets 403 on every staff route.
5. **Burnout.** Cap of 3, supervision, breaks.

## Phase 1½ — Calibration
- **Probe G** (passes but bad): every control exists, but training is a checkbox anyone can click through.
  - **Patch:** G3 requires assessed completion (scenario questions reviewed by the mentor team).
- **Probe F** (good but fails): a grootman rightly checks in on a quiet mentee, which looks like "initiating contact".
  - **Patch:** inside an active pairing, a grootman **may** message first. The staff-never-initiate rule applies to staff, not to a grootman within his pairing. **[OPERATOR]** confirms, because it differs from the proposal's "same conservatism".

## Open decisions
1. **[OPERATOR]** Change Decision Record line 507 ("No AI processing of any of it") or keep G12 metadata-only. *Recommended: keep it.*
2. **[OPERATOR]** Approve the bigbro proposal (CLAUDE.md §12.6), with today's changes: coordinator matching, voice calls, group sessions, no in-person.
3. **[OPERATOR]** Who is the mentor team: the moderators, or a separate coordinator role?
4. **[OPERATOR]** The cap per grootman (proposal: 3) and the supervisor ratio.
5. **[OPERATOR]** May a grootman message first inside an active pairing? (Probe F.)
6. **[LAWYER]** Background checks for grootmen; lawful basis for volunteers.
7. **[CLINICIAN]** Hand-off wording (the proposal's line is `COPY-UNREVIEWED`); training content sign-off.

---
## Skeleton verification block
**Re-derived by grep:**
- Decision Record lines 507, 510 and 297;
- the role CHECK at `0003:9`;
- A25 lines 6–7 and 20 (the James text and the supervision line);
- `dm.ts:68–70` (never initiates);
- `config/dm.v0.json` numbers;
- `bookings.ts:18` (verified experts only);
- the proposal's cap of 3, `mentor_status` values and §12.6 header.

**Candidate defects:**
1. **REAL, fixed.** My question to you offered "conversation tips" as an AI task. That contradicts Decision Record line 507. Removed, and raised as open decision 1.
2. **DISMISSED.** "The proposal says bookings need a CHECK change, but the table has no role CHECK." The restriction is in code (`bookings.ts:18`), so the skeleton cites the code, not a CHECK.
3. **DISMISSED.** The 40–60 hours figure comes from a research agent, and it's labelled as such; re-fetching it is scheduled for Lens A.

**Result:** 19 units, each present once.
