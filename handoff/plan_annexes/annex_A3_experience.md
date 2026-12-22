# Annex A3: findings returned by a review agent on 7 Nov 2026

> Saved verbatim from the agent's reply (the agent could not write files itself). Agent output is model-written; source quotes inside it are from the pack's documents.

I couldn't write `/home/claude/plan/findings_A3_experience.md`: the harness blocks sub-agents from writing report files. The summary is below. The full 400-row table is in the appendix at the end; please save it to that path.

**Limits:** Coverage was judged by keyword search plus spot reads of about 40 entries, so confidence is medium. Canonical lines 1–180 were not read. Read only in part: the Screens List (its "Read this first" section and counts), Coping Toolkit (appendices not read), Tim Gabe (taken from canonical), the two evidence docs, and Sticker Research (phrases not read row by row). The file named Screen_Design_System_v2 actually contains "v3, 4 Sep". Nothing was checked against code.

## Coverage counts (400 rows, E-001 to E-400)
| | Rows |
|---|---|
| COVERED by a START or Amendment step (U2 and the UI prompt count, via Step 5) | 98 |
| COVERED-VIA-SCREENS-LIST | 183 |
| COVERED-VIA-MASTER-PLAN (no START step names that section) | 41 |
| NOT COVERED | 64 |
| n/a (superseded or do-not-build) | 14 |

**Structural gaps:**
- No START step names Master Plan §2.6 (offline demo), §2.7 (competition demo) or §2.1's "then the experience items (Experience Excellence §8)". START steps only cite §2.2, §2.3 and §2.5.
- The per-role demo paths are not defined in any document I read.
- No step runs the R17 hallway test with first-time users.

## NOT COVERED (64)
- E-043 Live-update transport for huddles (OPEN)
- E-054 R17 hallway test with first-time men
- E-057 Measuring <2 min to first useful action, day-30 return, <3 min to Home
- E-063 Data-free (reverse-billed) access, deferred
- E-064 Data-per-session display and demo bytes counter
- E-073 Website copy: 12 official languages, not 11
- E-078 Monthly moderator clinical supervision (ops)
- E-107 DHIS indicator dictionary / FHIR
- E-108 HTA domains, WHO-5, NICE ESF
- E-112 Independent privacy/security audit
- E-119 Experts list showing e2e test accounts as VERIFIED
- E-124 Queued writes bound to the account (shared phone)
- E-126 Surface 4xx refusals
- E-133 Staff claim double-submit
- E-145 Resilience panel for judges
- E-147 Showcase §2c serious visual list
- E-148 Showcase §2d minor visual list
- E-149 Code minor list F17–F29
- E-152 On-device room suggestion
- E-162 Offline demo U12: demo script and claim reconciliation
- E-164 U1b: re-check offline tests under true offline
- E-166 Voice/tone guide (N109), "one joke per screen"
- E-169 Common-ground line "You're both working towards…" (N108)
- E-171 Silent-switch test on real phones
- E-177 Shoutout daily cap
- E-209 Brotherhood pilot measures (WHO-5)
- E-211 Server-side sticker categories
- E-213 "What works here" line in each message box
- E-230 Voice notes (roadmap)
- E-249 Hospitality pilot measures
- E-250 Hospitality audits H2/H5/H6/H13 as loops
- E-279 Naming sweep (triage/assess/detect/diagnose)
- E-284 Semantic red for click-to-call (OPEN, clinician)
- E-286 Motion ≤200 ms
- E-287 Staff surfaces visually separate from member space
- E-288 Verified-on date the same size as the number
- E-290 Anonymous reach-back (device-held capability)
- E-294 Second server
- E-295 "This number didn't work" button; daily source comparison
- E-302 Readable "what we hold about you" view
- E-303 Deletion de-identifies other people's copies instead of cascading
- E-304 Complete export plus coverage audit
- E-305 Correction request routed to the Information Officer
- E-306 Backup retention and purge-on-restore
- E-307 Next-of-kin / law-enforcement process
- E-310 TalkBack and switch-control passes; Please Call Me
- E-322 Coping demo path
- E-324 Sticker do-not-use list
- E-325 Sticker imagery rules
- E-327 Sticker open decisions
- E-328 70 flagged sticker rows (clinician)
- E-336 Partner demo
- E-344 Pros' hours
- E-349 Consultation online queue
- E-354 Restorative bans and probation
- E-355 Sealed envelope
- E-356 Research follow-up of men who decline help
- E-357 Opportunity hubs
- E-358 Divorce circle
- E-361 Feed order with pro content at fixed intervals
- E-381 Count drafts abandoned after the heavy-words card
- E-382 Verdict 1: one more prosecution and cold read
- E-383 Verdict 2: derived-link spot-check
- E-392 Verdict 5: [B] claims not re-checked

## Conflicts (canonical or higher-ranked text wins)
- **K1 Reaction counts:** the Interaction Rules Audit says public by default; canonical 25 Oct says hidden by default.
- **K2 Welcome card:** "everyone, always" (17 Oct) vs "he sees it first, Share it / Not now" (25 Oct).
- **K3 Moderators:** volunteer room mods (Interaction Rules Audit, Hilda) vs both tiers paid and hired from outside (19 Oct).
- **K4 Journal:** "Nobody else ever reads it" vs pro journal requests (24 Oct).
- **K5 Look:** white + brown, system fonts, "no dark surfaces" still appear in the Visual System, the Screen Design System, Consumer Context, Hilda, the Coping shell, screens-list ON-08 ("within the brown system") and Master Plan §7 colour rows. The 6 Nov dark theme wins.
- **K6 Tool lengths:** box breathing 1/3/5 min vs 1/2/5, default 2.
- **K7 "How do you feel now?":** optional (Coping spec) vs always asked.
- **K8 Stickers:** hidden in demo vs text-only.
- **K9 Alerting:** auto-refresh only / voice call vs push → SMS → escalation, no voice.
- **K10 Deletion:** 30-day hold / 7-day undo vs undo window OPEN, lawyer sets it.
- **K11 Onboarding order:** the old orders are superseded.
- **K12 Goal presets:** "No health or religion presets" vs a separate explicit consent for those picks.
- **K13 Pro announcement:** held until the lawyer checks HPCSA Rule 3(2).
- **K14 Names and tabs:** Inner circles and the Indaba/You tabs are superseded.
- **K15 Pep talks:** "do not build as written".
- **K16 Streak repair:** superseded by "days you showed up".
- **K17 Consultation audio/video:** needs a §12.5 addendum.
- **K18 "Not yet checked":** Showcase calls showing the label a flaw; canonical requires the label.
- **K19 Tap targets:** UI prompt and Antonio say 44 px; Master Plan C-44 says ≥48 dp. Master Plan outranks the prompt.
- **K20 Benchmarks:** a 7-day return is compared with the day-30 3.3% median, which Master Plan §3 forbids.
- **K21 Man Power (possible):** "Man Power never appears in Plans" vs Plan steps earning points.
- **K22 Possible:** a "what works here" line vs the R17 helper-text rule.
- **K23 Possible:** a pro-side countdown vs "no countdowns on care".
- **K24 Component ids:** the UI prompt still says C01–C46/T1–T4; U2 adds T5, C47 and C48.

## Screens list counts (recomputed by script)
- **Entries:** 612; 602 unique codes.
- **By disposition:** changed 284, keep 201, NEW 88, MERGED 16, REMOVED 11, renamed 7, moved 5. This matches the legend; MJ-16's name contains "— open", which a naive parse misreads.
- **By status (first tag letter):** [D] 330, [P] 162, [B] 82, [R] 11, untagged 27 (the MERGED and REMOVED entries). Pure tags: D 289, P 157, B 66, R 11; 62 entries have mixed tags.
- **By section:** §1 49, §2 60, §3 58, §4 55, §5 35, §6 59, §7 54, §8 76, §9 40, §10 58, §11 51, §12 17.
- **Marker lines:** OPEN 183, UNSIGNED 81, §12.6 39.

## Verdict "What remains" (verdict: STRUCTURAL CEILING, delivered as BEST-ACHIEVED)
1. Consistency after the round-10 fixes is not re-proven. NOT COVERED.
2. 151 derived "Also linked" lines were never hand-checked. NOT COVERED.
3. N100 and N106 codes are used twice. In START §5.
4. OPEN/UNSIGNED items: worried flags vs the distress queue; GM-31; download undo; undo after a phone wipe (ST-23); webinars under 18+; A25 copy. All in START §5.
5. [B] claims were never re-checked against code. NOT COVERED.

---
## APPENDIX: full table, to save as `/home/claude/plan/findings_A3_experience.md`
Source abbreviations used in the table: CAN = canonical decisions; U2; UIP = UI Build Prompt; AM = Amendment; MP = Master Plan; SL = Screens List; EE = Experience Excellence; SR = Showcase Readiness; ODP = Offline Demo Plan; WMO = Welcome/Milestones/Onboarding; BG = Brotherhood Growth; IRA = Interaction Rules Audit; HS = Hospitality; SMA = Show Me Around; BMJ = Better Me Journal; SP = Spacing; SDS = Screen Design System; VS = Visual System; FW = Feature Walkthrough; AN = Antonio; FE = Feaster; BMX = Better Man Excellence; CT = Coping Toolkit; STK = Stickers; AV = Avatar Builder; SI1 = Screen Inventory v1; CP = Community Partners; BA = Barriers; EVE/EVS = evidence docs; HF = Hilda; CC = Consumer Context; VER = Verdict.

Stops: G = §12.6 grootman design, C = clinician, L = lawyer, O = operator.

| ID | Requirement | Source | Type | Status | Stops | Coverage | Notes |
|---|---|---|---|---|---|---|---|
| E-001 | Dark warm theme default, light option, remembered | CAN 6 Nov; UIP | rule | decided | O | COVERED (Step 5) | Flat vs softer look OPEN |
| E-002 | Website typefaces self-hosted woff2, subset, swap; identify accent font from CSS | CAN 6 Nov; UIP | build | decided | O | COVERED (Step 5) | |
| E-003 | Font licences read per file; OFL text; source recorded | CAN 6 Nov; AM §5 | build | to do | — | COVERED (Step 5; AM §5) | |
| E-004 | Gradients/shadows allowed; blur sparingly | CAN 6 Nov | rule | decided | — | COVERED (Step 5) | |
| E-005 | Image pipeline AVIF/WebP, srcset, Best-experience only, 0 KB saver, CI budget; convert avatar PNGs | CAN 6 Nov; AM §5; UIP | build | to do | — | COVERED (Step 5; AM §5) | |
| E-006 | AI-made/operator images labelled; no fake members | UIP | rule | decided | — | COVERED (Step 5) | |
| E-007 | Help/crisis screens plain, numbers first, <50 KB, JS off | CAN 6 Nov; START 2b | rule (LOCKED) | decided | — | COVERED (Step 2b, 5) | AAA proposed (O) |
| E-008 | /help guard test before restyle | START 2b | build | to do | — | COVERED (Step 2b) | |
| E-009 | Heavy-tap card appears at once (C31) | START 2a | build | decided | C | COVERED (Step 2a) | |
| E-010 | Mobile-first 390/360/320, 200% text, staff laptop layout | CAN 6 Nov; UIP | rule | decided | — | COVERED (Step 5) | |
| E-011 | Every screen, lighter check; full checks on demo paths | CAN 6 Nov | rule | decided | — | COVERED (Step 5) | Paths undefined (E-395) |
| E-012 | CLAUDE.md visual bullet rewrite, shown first | START 4 | build (text) | to do | O | COVERED (Step 4) | |
| E-013 | Repo pipeline; converter emits tokens first; screenshot diff | START 5; UIP | build | to do | — | COVERED (Step 5) | |
| E-014 | Fix mcsaweb defects (JS-off /help, border, label, offline, logo URL) | START §6 | build | measured | — | COVERED (Step 5) | |
| E-015 | Computed WCAG 2.2 AA contrast, both themes | UIP | rule | decided | — | COVERED (Step 5) | |
| E-016 | Budgets JS/fonts/images measured Slow 3G | UIP | build | proposal | O | COVERED (Step 5) | |
| E-017 | Typed adapter, contracts, fixtures, registry.json | UIP | build | decided | — | COVERED (Step 5) | |
| E-018 | Tap target size | UIP; AN; MP §3/§7 | rule | conflict | — | COVERED (Step 5) | K19 |
| E-019 | Legal line at joining C47 | CAN 7 Nov | build | UNSIGNED | L | COVERED (Step 5) | |
| E-020 | Honest success state; dialog only for Block | CAN 7 Nov | rule | decided | — | COVERED (Step 5) | SL not updated |
| E-021 | WhatsApp tick model C07 | CAN 7 Nov | build | decided | — | COVERED (Step 2c, 5) | |
| E-022 | "Sent to the on-call team" only after server confirms | CAN 7 Nov | build (crisis) | decided | C | COVERED (Step 2c) | |
| E-023 | "Seen by a counsellor" | CAN 7 Nov | open/do-not-build | OPEN | C | COVERED (Step 2c) | |
| E-024 | Errors C48; help path falls back to static card | CAN 7 Nov | rule | decided | — | COVERED (Step 5) | |
| E-025 | No spinner without words; no loader on Help; staged loaders only celebrations | CAN 7 Nov | rule | decided | — | COVERED (Step 5) | |
| E-026 | Helper text R17 clarified | CAN 7 Nov | rule | decided | — | COVERED (Step 5) | |
| E-027 | Empty states C17, never dead end | CAN 7 Nov | rule | decided | — | COVERED (Step 5) | |
| E-028 | Don't ask twice; remembered on phone, wiped at log-out | CAN 7 Nov | rule | decided | — | COVERED-VIA-SCREENS-LIST (HP-07, HP-20, N2) | |
| E-029 | One icon set T5 | CAN 7 Nov | rule | decided | — | COVERED (Step 5) | |
| E-030 | Buttons name action C15; "Call now" stands | CAN 7 Nov | rule | decided | — | COVERED (Step 5) | |
| E-031 | "Clear filters" when ≥2 filters | CAN 7 Nov | rule | decided | — | COVERED (Step 5) | |
| E-032 | Never cut off list | CAN 7 Nov | rule | decided | — | COVERED (Step 5) | |
| E-033 | Permissions at the moment they help | CAN 7 Nov | rule | decided | — | COVERED (Step 5) | |
| E-034 | Antonio layout/flow reference | AN; START 5 | rule | reference | — | COVERED (Step 5) | |
| E-035 | Sign-in modal only on post/book/join; Help outside modals | AN | build | decided | — | COVERED (Step 5) | |
| E-036 | Own post shown "Saved on this phone", then ticks | AN | build | decided | — | COVERED (Step 5) | |
| E-037 | Intl.RelativeTimeFormat, no date library | AN | build | proposal | — | COVERED (Step 5) | |
| E-038 | Fireside end points, no infinite feed/autoplay | AN; CAN 24 Oct | rule | decided | — | COVERED (Step 5) | |
| E-039 | Leave list (follower/like counts, base64, email auth, toasts, React stack) | AN | do-not-build | decided | — | COVERED (Step 5) | |
| E-040 | Safety in rooms (Help first, heavy-words card, held posts, block, second look) | AN | build | decided | C | COVERED (Step 5) | |
| E-041 | Validate requests, shared rate limits, audit logging | AN | build | proposal | — | COVERED-VIA-MASTER-PLAN (§2.2 item 4) | |
| E-042 | Crew huddle screen | AN; BG | build | decided | G | COVERED-VIA-SCREENS-LIST (N90, GM-16) | |
| E-043 | Huddle live transport (SSE/polling; audio later) | AN | open question | OPEN | O | NOT COVERED | |
| E-044 | Search skips crews, messages, sensitive Firesides | CAN 25 Oct | rule | decided | — | COVERED-VIA-SCREENS-LIST (A16) | |
| E-045 | Plan offers a person; "Man Power never appears in Plans" | BMX; UIP | build | proposal | O, G | COVERED (Step 7) | K21 |
| E-046 | "Make it smaller?" | BMX | build | proposal | O | COVERED (Step 7) | |
| E-047 | Day 3/7/14 touchpoints (placeholders) | BMX | build | proposal | O, G | COVERED (Step 7) | |
| E-048 | "Because you…" + Reset what the app learned | BMX | build | decided/proposal | — | COVERED (Step 7) | SL BM-41, MS-24 |
| E-049 | Progress = actions; no mind scores | BMX | rule | decided | — | COVERED (Step 7) | |
| E-050 | AI personalisation A/B/C/none; no hooks | BMX | open question | OPEN | O, L | COVERED (Step 7; START §5) | |
| E-051 | Better Man aims | BMX §2 | open question | proposal | O | COVERED (START §5) | |
| E-052 | Programmes after screening and consent | BMX | rule | proposal | C | COVERED (Step 7) | |
| E-053 | Better Man quality gates | BMX §7 | rule | proposal | O | COVERED (Step 5, 7) | |
| E-054 | R17 hallway test with first-time men | CAN 27 Oct | build (test) | decided | O | NOT COVERED | |
| E-055 | "Evidence-based"/"inspired by", never "proven"/"treatment" | CAN | rule | decided | — | COVERED-VIA-SCREENS-LIST (N92, N115) | |
| E-056 | Value-based retention | EE §1 | rule | decided | — | COVERED (Step 5) | |
| E-057 | Measure <2 min first action, day-30, return after help | EE §2; HS; WMO | measure | targets OPEN | O | NOT COVERED | |
| E-058 | M1: webinars need no account | EE §9 | rule | decided | — | COVERED-VIA-SCREENS-LIST (N5, A0) | |
| E-059 | M2 strength language, stories | EE; CAN 29 Oct | build | decided | C | COVERED-VIA-SCREENS-LIST (BM-43) | |
| E-060 | M3 opt-in weekly grootman check-in | EE; CAN 25 Oct | build | decided | G | COVERED-VIA-MASTER-PLAN (§6) | |
| E-061 | M4 opt-in reminders, neutral lock screen | EE | build | decided | O | COVERED-VIA-SCREENS-LIST (ON-19, HP-27, MS-26) | |
| E-062 | M5 "days you showed up" | EE; CAN | rule | decided | — | COVERED-VIA-SCREENS-LIST (MJ-23, A9) | |
| E-063 | M6 data-free access after competition | EE §9 | roadmap | deferred | O | NOT COVERED | |
| E-064 | Data per session shown; demo bytes counter | EE M6; HS H11 | build/demo | proposal | — | NOT COVERED | |
| E-065 | M7 PIN + quick exit every screen | EE §9 | build | decided | — | COVERED-VIA-SCREENS-LIST (X-31, N4, ST-21) | |
| E-066 | M8 WCAG 2.2 AA items | EE | rule | decided | — | COVERED-VIA-SCREENS-LIST (X-19, N31) | |
| E-067 | M8 SASL video, Deaf-led partner | EE §9 | build (content) | decided | O | COVERED-VIA-SCREENS-LIST (N5, N26, BM-17/18) | D-20 text fix |
| E-068 | M9 WhatsApp front door only | EE | rule (LOCKED) | decided | — | COVERED-VIA-SCREENS-LIST (§12) | |
| E-069 | M10 own trend | EE; CAN 26 Oct | build | decided | C | COVERED-VIA-SCREENS-LIST (MJ-24, BM-41) | |
| E-070 | M11 weekly ritual | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (N11, N90) | |
| E-071 | M12 offline-to-online bridge | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (N12, A0) | |
| E-072 | M13 pseudonymous share card | EE; HS | build | decided | — | COVERED (Step 5, C40) | |
| E-073 | Website: 12 official languages | EE §2 | rule (copy) | fact | O | NOT COVERED | |
| E-074 | Don't-use list (80% stat, etc.) | EE §2 | do-not-build | decided | — | COVERED (Step 5) | 80% stat not named |
| E-075 | D1 collapsed distress text | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (/review) | |
| E-076 | D2 exposure counter + 10-min pause | EE; CAN 26 Oct | build | N OPEN | C | COVERED-VIA-SCREENS-LIST (N58, PR-43) | |
| E-077 | D3 end-of-shift check-in, mod room | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (N58, N59) | |
| E-078 | D4 monthly supervision budgeted | EE §9 | ops | decided | O | NOT COVERED | |
| E-079 | D5 tier-then-age, SLA, claim locks | EE; FW | build | decided | C | COVERED-VIA-SCREENS-LIST (/review, /moderate) | |
| E-080 | D6 thread-only context | EE | rule | decided | — | COVERED-VIA-SCREENS-LIST (MD-08) | |
| E-081 | D7 reason presets auto-notice | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (MD-08/09, MS-18) | |
| E-082 | D8 appeal "second look" | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (MJ-06, N9) | |
| E-083 | D9 blind second review | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (N57) | |
| E-084 | D10 keyboard flow, no one-key approve | EE | rule | decided | — | COVERED-VIA-SCREENS-LIST (/moderate) | |
| E-085 | D11 recruiting, career path | EE; MP §6 | ops | decided part | O | COVERED-VIA-MASTER-PLAN (§6) | |
| E-086 | D12 statutory-report route | EE §9 | build | UNSIGNED | L | COVERED-VIA-SCREENS-LIST (N55, D3) | |
| E-087 | P1 verification bound to person | EE; MP §6 | build | decided | L | COVERED-VIA-SCREENS-LIST (PR-02, E1, E2) | |
| E-088 | P2 identified only to treating clinician | EE §9 | build | decided | L | COVERED-VIA-SCREENS-LIST (N28, ST-18) | |
| E-089 | P3 alerts can't fail; countdown; handover | EE | build (crisis) | superseded part | O, C | COVERED-VIA-MASTER-PLAN (§2.2 item 7) | K23 |
| E-090 | P4 caps, supervision, optional debriefs | EE; CAN 26 Oct | rule | decided | C | COVERED-VIA-SCREENS-LIST (PR-51, PR-53) | |
| E-091 | P5 light notes | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (PR-26) | |
| E-092 | P6 PHQ-9/GAD-7; item 9 → human | EE; MP §2.2 | build (crisis) | decided | C | COVERED-VIA-MASTER-PLAN (§2.2 item 16) | |
| E-093 | P7 SMS reminders | EE | build | decided | O | COVERED-VIA-SCREENS-LIST (HP-27) | |
| E-094 | P8 audio-first fallback | EE | build | decided | O | COVERED-VIA-SCREENS-LIST (N30, N47) | |
| E-095 | P9 CPD intention | EE §9 | rule | decided | — | COVERED-VIA-SCREENS-LIST (N50) | |
| E-096 | P10 captions, SASL interpreter | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (session entries) | |
| E-097 | P11 payment separation | EE | business | judgement | O | COVERED-VIA-MASTER-PLAN (§6) | |
| E-098 | Hybrid consultations | EE §9 | rule | lawyer | L | COVERED-VIA-SCREENS-LIST (N30) | |
| E-099 | A1 admin cockpit | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (N62, N63) | |
| E-100 | A2 breach flow | EE; AM S6 | build | decided | L | COVERED-VIA-SCREENS-LIST (N64) | |
| E-101 | A3 rights requests | EE | build | decided | L | COVERED-VIA-SCREENS-LIST (N62) | |
| E-102 | A4 honest admin hours | EE | rule | decided | — | COVERED-VIA-SCREENS-LIST (N62) | |
| E-103 | I1 disclosure control | EE; CAN 25 Oct | rule | decided | — | COVERED-VIA-SCREENS-LIST (RS console) | |
| E-104 | I2 two-person release + register | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (AD-02, N78) | |
| E-105 | I3 Five Safes tiers | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (N74, N75, RS-01) | |
| E-106 | I4 research package | EE | rule | decided | L | COVERED-VIA-SCREENS-LIST (ST-10, RS-07) | |
| E-107 | I5 DHIS/FHIR | EE | build | proposal | — | NOT COVERED | |
| E-108 | I6 HTA, WHO-5, NICE | EE | research | proposal | O | NOT COVERED | |
| E-109 | I7 aggregate only, no ads | EE; CAN | rule | decided | — | COVERED-VIA-SCREENS-LIST (S2) | |
| E-110 | I8 accessible dashboards | EE | rule | decided | — | COVERED-VIA-SCREENS-LIST (A13, N75) | partial |
| E-111 | I9a transparency report | EE | build | decided | — | COVERED-VIA-SCREENS-LIST (N69, N78) | |
| E-112 | I9b independent audit | EE | ops | decided | O | NOT COVERED | |
| E-113 | I10 defer DP | EE | do-not-build | decided | — | n/a | |
| E-114 | Judge slides per audience | EE §7 | demo | plan | O | COVERED-VIA-MASTER-PLAN (§2.7) | |
| E-115 | Experience order after crisis path | EE §8; MP §2.1 | order | decided | — | COVERED-VIA-MASTER-PLAN (§2.1) | no START step |
| E-116 | Must-not-say list | SR §1 | rule (copy) | decided | — | COVERED-VIA-MASTER-PLAN (§2.2, §3) | |
| E-117 | V1 text-only stickers | SR; CAN 25 Oct | build | decided | — | COVERED (Step 5) | K8 |
| E-118 | V2 Record decision button (D2) | SR | demo | merged | — | COVERED-VIA-SCREENS-LIST (/moderate) | |
| E-119 | V3 test accounts shown VERIFIED | SR | demo | found | — | NOT COVERED | |
| E-120 | V4 room description overflow | SR | demo | found | — | COVERED (Step 5) | |
| E-121 | V5/Q11 placeholder art offline | SR | build | decided | — | COVERED (Step 5, C27) | |
| E-122 | F1/F2 offline session + re-check | SR | build | approved | — | COVERED-VIA-SCREENS-LIST (X-06) | gaps per Verdict |
| E-123 | MCSA logo on landing/icon/splash | SR Q4 | build | decided | O | COVERED-VIA-SCREENS-LIST (N1) | |
| E-124 | F3 account-bound queue items | SR | build | proposed | — | NOT COVERED | |
| E-125 | F4/Q9 log-out without signal | SR | build | decided | — | COVERED-VIA-SCREENS-LIST (N38) | |
| E-126 | F5 surface 4xx refusals | SR | build | proposed | — | NOT COVERED | |
| E-127 | F6/Q17 sign-up retry same codes | SR | build | decided | — | COVERED-VIA-SCREENS-LIST (N2, N3) | |
| E-128 | F7 needs-signal with help link | SR; ODP | build | decided | — | COVERED-VIA-SCREENS-LIST (N80) | |
| E-129 | F9/F25 never clear text; queue all writes | SR; HS | build | approved | — | COVERED-VIA-MASTER-PLAN (§2.6) | |
| E-130 | F12 deletion copy fix | SR | copy | decided | — | COVERED-VIA-SCREENS-LIST (S2, N104) | |
| E-131 | F13 persistent storage | SR | build | proposed | — | COVERED-VIA-SCREENS-LIST (ON-01, N83) | |
| E-132 | F14 resilient install | SR | build | proposed | — | COVERED-VIA-SCREENS-LIST (ON-03) | |
| E-133 | F15 staff double-submit | SR | build | found | — | NOT COVERED | |
| E-134 | Q14 language remembered | SR | build | decided | — | COVERED-VIA-SCREENS-LIST (A0, X-16) | |
| E-135 | Q10 "Is this you?" after numbers | SR; CAN | build (crisis) | decided | C, L | COVERED-VIA-SCREENS-LIST (N20, A7) | |
| E-136 | Q5 "No counsellor is free" | SR | crisis copy | UNSIGNED | C | COVERED-VIA-SCREENS-LIST (HP-03, N21) | |
| E-137 | Q1 demo ticket claimed live | SR | demo | decided | — | COVERED-VIA-SCREENS-LIST (demo admin) | |
| E-138 | Q6 demo mode unsigned | SR | demo | decided | C | COVERED (Step 5, C09) | |
| E-139 | Q15 outcome closes ticket | SR | build | UNSIGNED | C, L | COVERED-VIA-SCREENS-LIST (HP-12) | K10 |
| E-140 | Q16 deletion pending check | SR | build | decided | — | COVERED-VIA-SCREENS-LIST (ST-23) | |
| E-141 | Q18 under-18 disclosure | SR | build | youth line missing | L, O | COVERED-VIA-SCREENS-LIST (ON-07) | |
| E-142 | Q19 export warning | SR | build | decided | — | COVERED-VIA-SCREENS-LIST (N35) | |
| E-143 | Q20 re-surface 1 h / 48 h | SR | build | UNSIGNED | C | COVERED-VIA-SCREENS-LIST (HP-26) | |
| E-144 | Offline content-free events, research opt-in | SR §4 | build | decided | — | COVERED-VIA-SCREENS-LIST (N67) | partial |
| E-145 | Resilience panel | SR §4 | demo | proposal | — | NOT COVERED | |
| E-146 | Test fixes + 4-condition × 5-browser set + rehearsal | SR §7 | tests | proposed | O | COVERED-VIA-MASTER-PLAN (§2.6) | partial |
| E-147 | Showcase §2c serious visual list | SR | demo | not re-checked | — | NOT COVERED | K18 |
| E-148 | Showcase §2d minor visual list | SR | demo | found | — | NOT COVERED (one item via MP §2.5 D-29) | |
| E-149 | Code minor F17–F29 | SR | build | found | — | NOT COVERED | |
| E-150 | Keep-for-demo list | SR §2e | demo | recorded | — | COVERED-VIA-SCREENS-LIST (A2, A9, A21, C08) | |
| E-151 | Decided non-LLM demo units | SR §5; AM §4a | build/demo | decided | C | COVERED (Step 3c) | |
| E-152 | On-device room suggestion | SR §5 | build | proposal | — | NOT COVERED | |
| E-153 | Bot/abuse heuristics | SR §5 | build | proposal | — | COVERED-VIA-MASTER-PLAN (§2.2 item 4) | |
| E-154 | Not-recommended AI list | SR §5 | do-not-build | decided | — | COVERED (START §3; AM §4d) | |
| E-155 | U3 write-endpoint inventory | ODP | build | plan | — | COVERED-VIA-MASTER-PLAN (§2.6) | |
| E-156 | U4/U5 queue writes after F-009 | ODP; MP | build | plan | — | COVERED-VIA-MASTER-PLAN (§2.6, §2.2) | |
| E-157 | U6 needs-signal | ODP | build | plan | — | COVERED-VIA-SCREENS-LIST (N80) | |
| E-158 | U7 last-seen data encrypted | ODP; CAN | build | approved | — | COVERED-VIA-MASTER-PLAN (§2.6) | |
| E-159 | U9 manifest icons; neutral icon | ODP; MP | build | plan | O | COVERED-VIA-MASTER-PLAN (§2.6) | |
| E-160 | U10 offline e2e sweep | ODP | tests | plan | — | COVERED-VIA-MASTER-PLAN (§2.6) | |
| E-161 | U11 rehearsal + backup video | ODP; MP | demo | plan | O | COVERED-VIA-MASTER-PLAN (§2.6) | |
| E-162 | U12 demo script + claim reconciliation | ODP | demo | plan | O | NOT COVERED | |
| E-163 | Rubric M1–M9, J1 | ODP | tests | plan | — | COVERED-VIA-MASTER-PLAN (§2.6) | M9 unnamed |
| E-164 | U1b re-check offline tests | ODP | tests | plan | — | NOT COVERED | |
| E-165 | Merge ODP into Showcase v2 | MP §2.6 | doc | approved | O | COVERED-VIA-MASTER-PLAN (§2.6) | |
| E-166 | Voice and tone guide, one joke max | WMO §1 | copy | COPY-UNREVIEWED | O | NOT COVERED | |
| E-167 | Striving picks N98 | WMO §2 | build | decided | — | COVERED-VIA-SCREENS-LIST (N98) | |
| E-168 | Separate consent for body/faith picks | MP §6 C-38 | rule | decided | L | COVERED-VIA-MASTER-PLAN (§6) | K12 |
| E-169 | Common-ground line N108 | WMO | build | spec | — | NOT COVERED | |
| E-170 | Walk-out N99 | WMO | build | decided | — | COVERED-VIA-SCREENS-LIST (N99) | |
| E-171 | Silent-switch test | WMO F-R4 | open | unverified | — | NOT COVERED | |
| E-172 | Welcome card "New Bruuuuu!!" | CAN 25 Oct | build | emoji count OPEN | O | COVERED-VIA-SCREENS-LIST (N100) | K2 |
| E-173 | "Aweh, welcome"; grootman welcome line | WMO | build | decided | G | COVERED-VIA-SCREENS-LIST (N100, N52) | |
| E-174 | Milestones of choices | WMO | build | decided | — | COVERED-VIA-SCREENS-LIST (N101) | |
| E-175 | Milestone share card | WMO | build | decided | — | COVERED-VIA-SCREENS-LIST (N101) | |
| E-176 | Shoutouts rules | WMO | build | decided | G | COVERED-VIA-SCREENS-LIST (N102, N103) | |
| E-177 | Shoutout daily cap | WMO | rule | not set | O | NOT COVERED | |
| E-178 | Member goodbye | WMO | build | decided | — | COVERED-VIA-SCREENS-LIST (N104) | |
| E-179 | Silent crew/Net leave; block in crew | WMO; IRA | build | decided | — | COVERED-VIA-SCREENS-LIST (crew leave entries) | |
| E-180 | Pro goodbye + handover | WMO | build | spec | — | COVERED-VIA-SCREENS-LIST (N105, PR-18) | |
| E-181 | Grootman stepping back | WMO | build | spec | G | COVERED-VIA-SCREENS-LIST (GM-35, N106) | |
| E-182 | Moderator stepping back | WMO; CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (N106) | |
| E-183 | 17 Oct onboarding order | WMO | superseded | superseded | — | n/a | K11 |
| E-184 | Just-in-time asks | WMO; CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (ON-20, ON-19, ON-08) | |
| E-185 | Pro onboarding | WMO; CAN 26 Oct | build | decided | L | COVERED-VIA-SCREENS-LIST (PR-01/02, E1, N107, N45) | |
| E-186 | "New verified expert" announcement | WMO | superseded | held | L | n/a | K13 |
| E-187 | Refer a brother to a pro | WMO | build | decided | — | COVERED-VIA-SCREENS-LIST (N110) | |
| E-188 | Ratings staff-only | WMO | build | decided | O, L | COVERED-VIA-SCREENS-LIST (HP-29, N112) | |
| E-189 | Crew matching, browse, invite | BG | build | decided | — | COVERED-VIA-SCREENS-LIST (N86, N87) | |
| E-190 | No crew match fallback | CAN 25 Oct | build | decided | — | COVERED-VIA-SCREENS-LIST (N87) | |
| E-191 | Start a crew | BG | build | decided | G | COVERED-VIA-SCREENS-LIST (N88) | |
| E-192 | Crew size + merge below 4 | BG | rule | decided | — | COVERED-VIA-SCREENS-LIST (crew merge entry) | |
| E-193 | Charter + small-group privacy | BG | build | decided | — | COVERED-VIA-SCREENS-LIST (MJ-19) | |
| E-194 | Weekly crew huddle | BG; IRA | build | decided | O | COVERED-VIA-SCREENS-LIST (N90) | |
| E-195 | Crew guide choice + absence rule | BG; CAN | rule | decided | G | COVERED-VIA-SCREENS-LIST (N88, N90) | |
| E-196 | Crew board | BG | build | decided/[P] | — | COVERED-VIA-SCREENS-LIST (N89) | |
| E-197 | Crew chat rules | BG; IRA | rule | decided | — | COVERED-VIA-SCREENS-LIST (N89, GM-16) | |
| E-198 | Sensitive crews private | BG | rule | decided | — | COVERED-VIA-SCREENS-LIST (N87, A15) | |
| E-199 | No crew-level figures out | BG | rule | proposal | — | COVERED-VIA-SCREENS-LIST (crew entry) | |
| E-200 | Plans (tiny step, if-then, look-back, pause) | BG; CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (N91–N93) | |
| E-201 | Starter goals expert-reviewed | BG | content | examples | C | COVERED-VIA-SCREENS-LIST (N92) | |
| E-202 | Solo challenges; crew goals | BG; CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (N94, N95, MJ-33) | |
| E-203 | Challenge safety rules | BG | rule | alcohol UNSIGNED | C | COVERED-VIA-MASTER-PLAN (§6) | |
| E-204 | "Not financial/medical advice" labels | BG | copy | decided | C | COVERED-VIA-SCREENS-LIST (N92) | label wording absent |
| E-205 | Wins wall | BG | build | decided | — | COVERED-VIA-SCREENS-LIST (N96) | |
| E-206 | Pass it down | BG | build | decided | — | COVERED-VIA-SCREENS-LIST (N97) | |
| E-207 | Link-ups, directions | BG; CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (N12, HP-32) | |
| E-208 | One line per circle | BG | copy | proposal | — | COVERED-VIA-SCREENS-LIST (N86) | |
| E-209 | Brotherhood pilot measures, WHO-5 | BG §7 | measure | plan | O | NOT COVERED | K20 |
| E-210 | Server reply rules | IRA | build | decided | — | COVERED-VIA-MASTER-PLAN (§2.4) | |
| E-211 | Server sticker categories | IRA A3 | build | decided | — | NOT COVERED | |
| E-212 | Block everywhere | IRA | build | decided | — | COVERED-VIA-MASTER-PLAN (§2.4) | |
| E-213 | "What works here" line | IRA B1 | copy | proposed | — | NOT COVERED | K22 |
| E-214 | Appreciation trimmed | IRA Q3 | rule | decided | — | COVERED-VIA-SCREENS-LIST (A6) | |
| E-215 | Counts hidden by default | CAN 25 Oct | rule | decided | — | COVERED (Step 5) | K1 |
| E-216 | Sensitive-room count line | IRA N6 | superseded | superseded | — | n/a | |
| E-217 | "I'm worried about him" | IRA | build | rate limit OPEN | C, O | COVERED-VIA-SCREENS-LIST (MJ-14, MS-16, GM-24) | |
| E-218 | Rally consent flow | IRA | build | decided | — | COVERED-VIA-SCREENS-LIST (MJ-16, A12) | |
| E-219 | No moderator on shift fallback | IRA | build | wait OPEN | G, O | COVERED-VIA-SCREENS-LIST (A12) | |
| E-220 | "Met in a Fireside" | IRA; CAN | rule | decided | — | COVERED-VIA-SCREENS-LIST (MS-03) | |
| E-221 | "Can we talk?" DM unlock | IRA; CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (MS-01, MS-03) | |
| E-222 | DMs private; told plainly | IRA | rule | decided | — | COVERED-VIA-SCREENS-LIST (A20) | |
| E-223 | Mood ring hidden by default | IRA | rule | decided | — | COVERED-VIA-SCREENS-LIST (A15, ST-06) | |
| E-224 | Read receipts two-way | IRA | rule | decided | — | COVERED-VIA-SCREENS-LIST (MS-09) | |
| E-225 | Delete/edit/edit history | IRA | build | values OPEN | O, L | COVERED-VIA-SCREENS-LIST (MJ-11/12, MD-16) | |
| E-226 | Room moderator powers | IRA; CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (MD-04, MJ-06) | |
| E-227 | Volunteer room mods | IRA | superseded | superseded | — | n/a | K3 |
| E-228 | Ask an expert cap 3 | IRA; CAN | build | records OPEN | L | COVERED-VIA-SCREENS-LIST (HP-20) | |
| E-229 | Grootman–mentee messaging | IRA | build | decided | G, O | COVERED-VIA-SCREENS-LIST (A25, GM-14) | |
| E-230 | Voice notes later | IRA Q19 | roadmap | not for demo | O | NOT COVERED | |
| E-231 | Stickers in DMs | IRA | rule | decided | — | COVERED-VIA-SCREENS-LIST (A6 DM) | |
| E-232 | Remove minors flag | IRA | build | decided | — | COVERED-VIA-MASTER-PLAN (§2.4) | |
| E-233 | Interaction OPEN values | IRA; CAN | open | OPEN | O, L | COVERED-VIA-SCREENS-LIST (marked OPEN) | |
| E-234 | H1 + dead-end audit | HS | rule | decided | — | COVERED (Step 5) | audit unnamed |
| E-235 | H2 error audit | HS | audit | plan | — | COVERED (Step 5) | |
| E-236 | H3 nothing typed lost | HS | rule | decided | — | COVERED (Step 5) | |
| E-237 | H4 status visible | HS | rule | decided | — | COVERED (Step 2c) | |
| E-238 | H5 undo or confirm | HS | audit | decided | — | COVERED (Step 5, C20) | |
| E-239 | H6 boundaries everywhere | HS; MP §7 | audit | decided | — | COVERED-VIA-MASTER-PLAN (§7) | |
| E-240 | H7 no dark patterns | HS | audit | decided | — | COVERED (Step 5) | |
| E-241 | H8 language honesty | HS; MP §2.5 | rule | decided | — | COVERED (Step 3) | |
| E-242 | H9 peers welcomed | HS | build | judgement | — | COVERED-VIA-SCREENS-LIST (N11, N90) | partial |
| E-243 | H11 INP ≤200 ms | HS | rule | decided | — | COVERED (Step 8) | |
| E-244 | H12 accessibility + screen-reader run | HS | rule | decided | — | COVERED (Step 5) | TalkBack unnamed |
| E-245 | H13 share URL test | HS | test | decided | — | COVERED (Step 5) | |
| E-246 | H14 graceful goodbyes | HS | rule | decided | — | COVERED-VIA-SCREENS-LIST (N38, N104) | |
| E-247 | H15/H16 | HS | rule | decided | — | COVERED (Step 2, 5) | |
| E-248 | H17 courtesy + native review | HS; CAN | rule | decided | O | COVERED (Step 5) | |
| E-249 | Hospitality pilot measures | HS §4 | measure | plan | O | NOT COVERED | K20 |
| E-250 | Hospitality audit loops | HS §5 | order | plan | — | NOT COVERED | |
| E-251 | Tour offer and replay | SMA; CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (ON-30, A14) | |
| E-252 | Tour never after heavy/help/care | SMA | rule | decided | — | COVERED-VIA-SCREENS-LIST (ON-30) | |
| E-253 | Next/Back/Skip, no timers | SMA | rule | decided | — | COVERED-VIA-SCREENS-LIST (ON-30) | |
| E-254 | Real screens only | SMA | rule | decided | — | COVERED-VIA-SCREENS-LIST (ON-30, X-39) | |
| E-255 | Tour languages | SMA | rule | decided | O | COVERED-VIA-MASTER-PLAN (§6) | partial |
| E-256 | Tour data stored | SMA | rule | decided | — | COVERED-VIA-SCREENS-LIST (ON-30) | |
| E-257 | Men's route | SMA | copy | DRAFT | C | COVERED-VIA-SCREENS-LIST (ON-30) | |
| E-258 | Grootman route | SMA | copy | DRAFT | G | COVERED-VIA-MASTER-PLAN (§6) | |
| E-259 | Pro route | SMA | copy | DRAFT | — | COVERED-VIA-MASTER-PLAN (§6) | |
| E-260 | Challenge walkthrough | SMA; CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (MJ-32, MJ-29) | |
| E-261 | Tour wording | SMA | open | OPEN | O, C | COVERED-VIA-SCREENS-LIST (DRAFT) | |
| E-262 | Better Man dashboard | BMJ | build | decided | — | COVERED-VIA-SCREENS-LIST (N114) | |
| E-263 | SMART goal per lesson | BMJ | build | decided | — | COVERED-VIA-SCREENS-LIST (N115–N117, BM-30) | |
| E-264 | Co-signing | BMJ; CAN | build | window OPEN | G, O | COVERED-VIA-SCREENS-LIST (N116, N117) | |
| E-265 | Pro templates now, AI later | BMJ | build | decided | O, L | COVERED-VIA-SCREENS-LIST (N120) | |
| E-266 | Journal | BMJ; MP | build | decided | C | COVERED-VIA-SCREENS-LIST (N119) | |
| E-267 | Journal requests | CAN 24 Oct | build | decided | L | COVERED-VIA-MASTER-PLAN (§6) | K4 |
| E-268 | BMJ open values | BMJ | open | OPEN | O, C | COVERED-VIA-SCREENS-LIST (marked OPEN) | |
| E-269 | Spacing tokens | SP | build | decided | — | COVERED (Step 5) | |
| E-270 | Converter seams by R16 | SP; MP | build | decided | — | COVERED (Step 3, 5) | |
| E-271 | Raw-px audit | SP | build | decided | — | COVERED (Step 5) | |
| E-272 | text-box trim | SP | build | decided | — | COVERED (Step 5) | |
| E-273 | /help own unit | SP | rule | decided | — | COVERED (Step 2b, 5) | |
| E-274 | Real content for spacing | SP | rule | decided | — | COVERED (Step 5) | |
| E-275 | SDS v3 palette | SDS | superseded | superseded | — | n/a | K5 |
| E-276 | State by shape and word | SDS; VS | rule | consistent | — | COVERED (Step 5) | |
| E-277 | Help floor at bottom | SDS | superseded | superseded | — | n/a | |
| E-278 | Prototype banner | SDS | rule | earlier | — | COVERED (Step 5, C08) | |
| E-279 | Naming sweep | SDS | rule | earlier | — | NOT COVERED | |
| E-280 | Design refusals | SDS | rule | earlier | — | COVERED-VIA-SCREENS-LIST (A15, E2, GM-25) | |
| E-281 | SDS nav | SDS | superseded | superseded | — | n/a | |
| E-282 | VS tokens/system fonts | VS | superseded | superseded | — | n/a | |
| E-283 | Crisis screen max contrast | VS | rule | decided | — | COVERED (Step 2b, 5) | |
| E-284 | Semantic red? | VS | open | OPEN | C | NOT COVERED | |
| E-285 | Cheap LCD tonal steps | VS | rule | judgement | — | COVERED (Step 5) | test unnamed |
| E-286 | Motion ≤200 ms | VS | rule | judgement | — | NOT COVERED | |
| E-287 | Staff surfaces separated | VS | rule | judgement | — | NOT COVERED | |
| E-288 | Verified date same size | VS | rule | judgement | — | NOT COVERED | |
| E-289 | Staff alerting content-free | FW; CAN C-69 | build (crisis) | decided | O | COVERED-VIA-MASTER-PLAN (§2.2 item 7) | |
| E-290 | Anonymous reach-back | FW U3 | build (crisis) | decided | L | NOT COVERED | |
| E-291 | "I'm OK now" | FW; CC | build (crisis) | decided | C | COVERED-VIA-SCREENS-LIST (HP-12) | |
| E-292 | Text route to emergency services | FW | crisis | decided | O | COVERED-VIA-SCREENS-LIST (N23, A8) | |
| E-293 | Children's helpline | FW | crisis | not verified | O | COVERED-VIA-SCREENS-LIST (ON-07, /help) | |
| E-294 | Second server | FW | ops | decided | O | NOT COVERED | |
| E-295 | "Number didn't work" button; daily check | FW | crisis | decided | O | NOT COVERED | |
| E-296 | On-phone pre-sort ask | FW U4 | build | decided | C | COVERED-VIA-SCREENS-LIST (MJ-07) | |
| E-297 | Replies to flagged posts held | FW | build | decided | — | COVERED-VIA-SCREENS-LIST (MJ-09) | |
| E-298 | Word list v2 | FW | build | decided | C | COVERED (Step 3c) | |
| E-299 | Harm-to-others escalation; nurses | FW | rule | lawyer | C, L | COVERED-VIA-MASTER-PLAN (§6) | |
| E-300 | Terms of use | FW | legal text | decided | L | COVERED (Step 5, C47) | |
| E-301 | Re-confirm identity export/delete | FW; CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (N35, N36) | |
| E-302 | "What we hold" readable view | FW U13 | build | decided | — | NOT COVERED | |
| E-303 | De-identify, don't cascade | FW U13 | build | decided | L | NOT COVERED | |
| E-304 | Complete export + audit | FW | build | decided | — | NOT COVERED | |
| E-305 | Correction request → IO | FW | build | decided | L | NOT COVERED | |
| E-306 | Backup retention + purge on restore | FW | ops | decided | O, L | NOT COVERED | |
| E-307 | Next-of-kin process | FW | process | decided | L, C | NOT COVERED | |
| E-308 | Staff wellbeing plan; ethics; insurance | FW U17 | ops | decided | O | COVERED-VIA-SCREENS-LIST (PR-53, GM-48, N58) | partial |
| E-309 | (Pty) Ltd not NPC | FW; MP | copy | decided | L | COVERED (Step 2) | |
| E-310 | TalkBack/switch tests; Please Call Me | FW | tests | found | — | NOT COVERED | |
| E-311 | Tools by need + info sheet | CT | build | decided | C | COVERED-VIA-SCREENS-LIST (BM-35, BM-37) | |
| E-312 | Calm shell | CT; U2 C45 | build | decided | — | COVERED (Step 5) | K6 |
| E-313 | After-tool questions | CT; CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (BM-38) | K7 |
| E-314 | Booking offer rules | CT | build | thresholds OPEN | O | COVERED-VIA-SCREENS-LIST (BM-38) | |
| E-315 | After Breathe with me → Help | CT | crisis | decided | C | COVERED-VIA-SCREENS-LIST (MJ-03) | |
| E-316 | Tool answers use | CT | rule | decided | — | COVERED-VIA-SCREENS-LIST (BM-41, PR-52) | |
| E-317 | Where tools appear | CT | build | decided | G | COVERED-VIA-SCREENS-LIST (MJ-22) | |
| E-318 | Tools earn no Man Power | CT | rule | decided | — | COVERED-VIA-SCREENS-LIST (BM-35) | |
| E-319 | Left-out techniques | CT | do-not-build | decided | — | COVERED-VIA-SCREENS-LIST (tool player entry) | |
| E-320 | Added needs (sleep, anger, loneliness, focus, autism, body, low mood) | CT §7 | build | adopted | C | COVERED-VIA-SCREENS-LIST (BM-35, N31) | partial |
| E-321 | Figures checked before public use | CT; MP §3 | rule | decided | — | COVERED-VIA-MASTER-PLAN (§3) | |
| E-322 | Coping demo path | CT §4 | demo | plan | — | NOT COVERED | |
| E-323 | Stickers first-party; no experts | STK | rule | decided | — | COVERED-VIA-SCREENS-LIST (A6) | |
| E-324 | Sticker do-not-use list | STK | do-not-build | research | — | NOT COVERED | |
| E-325 | Sticker imagery rules | STK | rule | research | — | NOT COVERED | |
| E-326 | Sticker alt text | MP §7 D-35 | build | proposal | O | COVERED-VIA-MASTER-PLAN (§7) | |
| E-327 | Sticker open decisions | STK | open | OPEN | C, O | NOT COVERED | |
| E-328 | 70 flagged sticker rows | STK | open | OPEN | C | NOT COVERED | |
| E-329 | Avatar builder | AV | superseded | superseded | — | n/a | |
| E-330 | Screen Inventory v1 | SI1 | superseded | history | — | n/a | |
| E-331 | Partners in directory, labelled | CP | build | decided | — | COVERED-VIA-SCREENS-LIST (N121, N122) | |
| E-332 | Partner webinars/lessons | CP | build | decided | — | COVERED-VIA-SCREENS-LIST (L1, N26) | |
| E-333 | Partner bookings/onboarding later | CP | roadmap | later | O, L | COVERED-VIA-SCREENS-LIST (N123, CP-02) | |
| E-334 | Partner guardrails | CP | rule | decided | — | COVERED-VIA-SCREENS-LIST (N121, N122) | |
| E-335 | Healers/faith leaders as partners | CAN; MP | build | route OPEN | O | COVERED-VIA-MASTER-PLAN (§6) | |
| E-336 | Partner demo | CP | demo | plan | — | NOT COVERED | |
| E-337 | "Is this normal?" cards | BA | build | adopted | C | COVERED-VIA-SCREENS-LIST (BM-39) | |
| E-338 | Finish what you start | BA | build | rule awaiting | O, C | COVERED-VIA-SCREENS-LIST (N29) | |
| E-339 | "I'd prefer a man" | BA | build | adopted | — | COVERED-VIA-SCREENS-LIST (HP-20, A22, N49) | |
| E-340 | Working with men module | BA | build | adopted | C | COVERED-VIA-SCREENS-LIST (N50, N107) | |
| E-341 | Drinking/drugs card | BA | build | adopted | C, O | COVERED-VIA-SCREENS-LIST (BM-35, A8) | |
| E-342 | People who love him page | BA | build | not written | — | COVERED-VIA-SCREENS-LIST (ON-32) | |
| E-343 | G0 measures | BA | measure | adopted | — | COVERED-VIA-SCREENS-LIST (N74, HP-31, HP-26) | |
| E-344 | Pros' hours | BA | open | not checked | O | NOT COVERED | |
| E-345 | Engagement evidence; text-to-SQL caution | EVE | rule | research | — | COVERED-VIA-SCREENS-LIST (research console) | |
| E-346 | Staff wellbeing evidence; interactive blur | EVS | rule | research | — | COVERED-VIA-SCREENS-LIST (N58, PR-53, GM-48) | partial |
| E-347 | R4b.1 hand-offs end to end | HF; MP §3 C-71 | rule | stands | — | COVERED-VIA-MASTER-PLAN (§3) | |
| E-348 | Hilda history items | HF | superseded | history | — | n/a | K3, K14 |
| E-349 | Consultation online queue | HF; CC | build | history | O | NOT COVERED | |
| E-350 | No-show policy | HF | build | proposal | O, L | COVERED-VIA-SCREENS-LIST (PR-23, A24) | |
| E-351 | ID at first consultation | HF; CAN | build | decided | L | COVERED-VIA-SCREENS-LIST (N30, PR-25) | |
| E-352 | Consumer Context vocabulary/visuals | CC | superseded | stale | — | n/a | |
| E-353 | AI pep talks | CC | do-not-build | MP §2.8 | — | n/a | K15 |
| E-354 | Restorative bans, probation | CC | build | designed | C | NOT COVERED | |
| E-355 | Sealed envelope | CC | build | designed | C, L | NOT COVERED | |
| E-356 | Decliner follow-up research | CC | open | OPEN | L | NOT COVERED | |
| E-357 | Opportunity hubs | CC | build | proposed | O | NOT COVERED | |
| E-358 | Divorce circle | CC | build | proposed | O | NOT COVERED | |
| E-359 | Indaba talks | CC | build | designed | — | COVERED-VIA-SCREENS-LIST (N26, BM-17, BM-18) | |
| E-360 | What-never-to-say list | CC §9 | copy | decided | — | COVERED-VIA-MASTER-PLAN (§3) | partial |
| E-361 | Feed order, pro content intervals | CC | rule | built (prototype) | — | NOT COVERED | |
| E-362 | Rive for celebrations | CAN; MP §4 | build | approved | O | COVERED-VIA-MASTER-PLAN (§4) | |
| E-363 | A/B test limits | CAN 24 Oct | rule | decided | — | COVERED-VIA-SCREENS-LIST (C39) | partial |
| E-364 | Autoplay rule | CAN; MP | rule | decided | — | COVERED-VIA-SCREENS-LIST (L1) | |
| E-365 | Accessibility settings by function | CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (ON-08, N31) | |
| E-366 | Heavy-tap alert line | CAN 25 Oct | crisis copy | UNSIGNED | C | COVERED-VIA-SCREENS-LIST (MJ-01, MJ-03) | |
| E-367 | Make it work better for me | CAN 26 Oct | build | decided | — | COVERED-VIA-SCREENS-LIST (ON-29) | |
| E-368 | Integrations | CAN 26 Oct | build | approved | — | COVERED-VIA-SCREENS-LIST (ON-01, BM-42) | |
| E-369 | Founding cohort | CAN 26 Oct | build | decided | — | COVERED-VIA-SCREENS-LIST (ON-31, A0) | |
| E-370 | Applicant wall lines | CAN 26 Oct | copy | UNSIGNED | L | COVERED-VIA-SCREENS-LIST (X-38, X-40) | |
| E-371 | Awards | CAN 29 Oct | build | decided | G | COVERED-VIA-SCREENS-LIST (MJ-34/35, BM-26) | |
| E-372 | Man Power model | CAN; MP | build | decided | — | COVERED-VIA-SCREENS-LIST (PF-03, AD-13) | |
| E-373 | Fireside challenges | CAN | build | decided | — | COVERED-VIA-SCREENS-LIST (MJ-25–MJ-31) | |
| E-374 | Encouragement + supportive messages | CAN 25 Oct | build | heavy line UNSIGNED | C | COVERED (Step 5, C34) | |
| E-375 | Micro-survey limits | CAN 25 Oct | build | decided | — | COVERED-VIA-SCREENS-LIST (research entries) | |
| E-376 | Your week / in check-ins | CAN 26 Oct | build | decided | C | COVERED-VIA-SCREENS-LIST (MJ-23, MJ-24) | |
| E-377 | Try this too | CAN 26 Oct | build | decided | — | COVERED-VIA-SCREENS-LIST (N96, N92) | |
| E-378 | One-tap share of help experience | CAN 29 Oct | build | decided | L | COVERED-VIA-SCREENS-LIST (HP-30) | |
| E-379 | Help layout and Pros part | CAN 29 Oct | build | decided | — | COVERED-VIA-SCREENS-LIST (A8, BM-40, BM-35) | |
| E-380 | Held-post / heavy-words wording | CAN 29 Oct | copy | UNSIGNED | C | COVERED-VIA-SCREENS-LIST (HP-15, MJ-07) | |
| E-381 | Count abandoned drafts | CAN 29 Oct | measure | proposal | C | NOT COVERED | |
| E-382 | Verdict 1 | VER | open | open | O | NOT COVERED | |
| E-383 | Verdict 2 | VER | open | open | — | NOT COVERED | |
| E-384 | Verdict 3 | VER | open | spec-conflict | O | COVERED (START §5) | |
| E-385 | Verdict 4a | VER | open | OPEN | O | COVERED (START §5) | |
| E-386 | Verdict 4b | VER | open | OPEN | O, G | COVERED (START §5) | |
| E-387 | Verdict 4c | VER | open | OPEN | O, L | COVERED (START §5) | |
| E-388 | Verdict 4d | VER | open | OPEN | O, L | COVERED (START §5) | |
| E-389 | Verdict 4e | VER | open | OPEN | O | COVERED (START §5) | |
| E-390 | Verdict 4f | VER | open | flagged | O, G | COVERED (START §5) | |
| E-391 | Verdict 4 general | VER | open | sign-off | C, L, O | COVERED (START §5) | |
| E-392 | Verdict 5 | VER | open | self-verification | — | NOT COVERED | |
| E-393 | AI showcase 4a units | AM §4a | demo | decided | — | COVERED (Step 3c) | |
| E-394 | Security showcase S1–S6 demo | AM §4b | demo | proposal | O | COVERED (Step 3c) | |
| E-395 | Competition demo paths | MP §2.7 | demo | decided | O | COVERED-VIA-MASTER-PLAN (§2.7) | paths unnamed |
| E-396 | Design System v2 doc | MP §7 | doc | accepted | — | COVERED-VIA-MASTER-PLAN (§7) | K5 |
| E-397 | Type scale 13 px floor | MP §7; U2 T2 | build | accepted; T2 superseded | O | COVERED (Step 3) | survival after 6 Nov unclear |
| E-398 | Native-speaker recordings | MP §7 | content | decided | O | COVERED-VIA-MASTER-PLAN (§7) | |
| E-399 | Remove A5 photo button | MP §2.5 | build | decided | — | COVERED (Step 3) | |
| E-400 | Glossary/five-languages/KZN fixes | MP §2.5 | build | decided | — | COVERED (Step 3) | |
agentId: ac896f0bdf140f96b (use SendMessage with to: 'ac896f0bdf140f96b', summary: '<5-10 word recap>' to continue this agent)
<usage>subagent_tokens: 460491
tool_uses: 80
duration_ms: 1198356</usage>