# Full build map (23 Dec 2026)

**Limits first.** 137 of 298 in-scope men's entries are marked `works`; most of the others open a page but save nothing. The counts come from `docs/plan/screens-612-tracker.json`. Many `works` rows rest on the November inventory and are re-tested here before they are trusted. "Not found" is a text search, not proof that nothing exists.

Order (operator, 22 Dec 2026, relayed by the supervisor): "make sure every app feature (planned and built) is fully fucntional starting with all the men's screens, then grootman, then professionals, then moderators then admin". A role is finished before the next starts. A staff piece that a men's feature needs is built with that feature.

| Role | 612 sections | Works | In scope |
|---|---|---|---|
| 1. Men | §1–§6 | 137 | 298 |
| 2. Grootman | §7 | 0 | 53 |
| 3. Professionals | §8 | 4 | 72 |
| 4. Moderators | §9 | 2 | 37 |
| 5. Admin, partners, sponsors, research | §10 | 1 | 54 |
| Shared states, built with the role that needs them | §11 | 8 | 50 |
| WhatsApp and USSD, last | §12 | 0 | 17 |
| **All** | | **152** | **581** |

612 entries, less 27 removed or merged and 4 roadmap (the operator put seven back on 23 Dec: ST-11, ST-12, N123, CP-03, CP-05, N76, X-11). An entry becomes `works` only when a named test does its main action and checks the saved result.

## Men: features in build order

Stores: **Op** operational, **Cl** clinical, **Phone** on his phone only. No new store is planned.

| # | Feature | 612 ids | Today | Store | Blocks |
|---|---|---|---|---|---|
| M1 | A post: read, reply, react, save, edit, delete | N8, MJ-10, MJ-11, MJ-12, MJ-13, N9 | built (F1, F30): a report also waits for signal | Op | length of the edit window (config) |
| M1b | Home, the room list and Search | A4, A5, A11, A16 | partly: only real posts and rooms once signed in (F25), older posts to the last one (F28), words that did not go are kept (F26); the Today card and the last-seen posts with no signal (F31): A4 works. a post waits for signal and a draft is never lost (F32); Search can look through all posts (F33). Left: a sticker in a post, voice (A5), talks and the directory in Search (A16) | Op | – |
| M2 | Held posts, staff notices, second look, outcome | MJ-06, MJ-09, MS-18, MS-19, MS-20, MS-21, MS-24, N56 | built (F5); MJ-09 still demo | Op | which posts are held is the Crisis session's call |
| M3 | Your week, days you showed up, milestones, preview | MJ-23, N27, PF-01, PF-02, PF-06, N101 | built (F3); MJ-23, N27, PF-06 work, the rest wait for crews or avatars | Op | – |
| M4 | Wins, pass it down, shoutouts | N96, MJ-17, N97, N102, N103 | built (F2, crew parts F7) | Op | – |
| M5 | Ask an expert (with the expert's inbox) | HP-20 to HP-23, PR-20, PR-21 | demo | Cl | waits for a table in the clinical store (Crisis builder, `needs-crisis.md`); answers need a verified expert on duty |
| M6 | Rally: ask, and the author's yes | MJ-15, MJ-16 | built (F6) | Op | – |
| M7 | Crews: browse, join, start, page, huddle, goal, awards, leave, merge | N86 to N90, MJ-18 to MJ-21, MJ-33 to MJ-35, ON-15 | built (F7, F8) | Op | crew guide rules come with the grootman screens |
| M8 | Man Power and Fireside challenges | MJ-25 to MJ-32, PF-03, PF-05, BM-24, BM-25 | built (F9) | Op | – |
| M9 | Firesides: request, rules, weekly ritual | N7, MJ-04, N11 | built (F10) | Op | – |
| M10 | New brothers strip and welcome card | N100 (ON-18 moves to M11: it needs the check-in counts) | card and strip built (F11); profile link and offline queue open | Op | – |
| M11 | Majita map | A13, ST-15, ON-18 | blocked: needs a daily count written on the check-in path (Crisis builder; see docs/plan/needs-crisis.md) | Cl to Analytics | totals of 10 or more only; counts per province only, no pins, small counts hidden, opt-in men only (operator, 12 Dec 2026: `status/operator-answers.md` on `kb/vault`) |
| M12 | Plans and co-signing, goals and journal in the current look | N91, N92, N115 to N117, BM-07 to BM-10, N119, BM-11 to BM-15, ST-16 | partly: a brother or grootman can co-sign (F12), goals and journal in the current look (F13); left: reminders, voice, backup | Phone, Op when shared | backup needs a design decision |
| M13 | Courses, tools, look-back, solo challenges | N114, BM-01 to BM-05, BM-35 to BM-41, N93 to N95 | partly; courses are demo copy | Op, Phone | course content and clinician sign-off |
| M14 | Tasks | BM-31, BM-32 | stub | Op | needs a setter: grootman or professional |
| M15 | Brother's fund and nominations | BM-45, BM-46 | stub | Op | sponsor money; staff side is AD-17 |
| M16 | Talks, events, link-ups, partners | N5, N26, BM-16 to BM-19, N12, N121, N122 | pages on demo data | Op | real hosts and partners |
| M17 | Bookings: change, first-time questions, "How was it?", refer | HP-24 to HP-31, N28 to N30, N110, PF-07 | partly: moving, cancelling, reminders in the app, two questions, "How was it?" and sharing it are real (F21). Left: refer (lawyer), sponsor codes and waitlist (HP-24, HP-25), sharing his details with a professional (N28), joining a call (N30) | Op | sponsor codes, a call provider |
| M18 | Messages: "Can we talk?", edit, delete, mute, receipts | A19 to A21, MS-01 to MS-13, MS-25 | partly: the inbox, the request, its answer and the conversation are real (F17); edit, delete, receipts and removing a conversation too (F18); mute, a blocked crew mate and the privacy page too (F19); what he writes, deletes or switches with no signal waits on the phone (F20). Left: stickers and voice in a conversation, a profile link and the worried page | Op | – |
| M19 | "I'm worried about him" | MJ-14, MS-16, MS-17 | stub | Cl | **Crisis session** owns the on-call queue |
| M20 | Net and safety plan | N15 to N18, HP-16 to HP-19, N24 | missing | Phone, Op | **Crisis session** first; own-plan wording is a clinician item |
| M21 | Help requests, care thread, follow-ups | HP-01 to HP-15, N20 to N23 | partly | Cl | **Crisis session** owns all of it |
| M22 | Joining: story, age, avatar, walk-out, tour, phone modes | ON-01 to ON-32, N2, N3, N98, N99, N113 | partly: joining, the walk-out and his scene are saved (F22, F26); the first visit says what was saved, and Home offers the home screen (F29). phone modes work (F44). Left: a tour he can run again, health and faith consent (N98, lawyer) | Phone, Op | sign-in belongs to the Crisis session |
| M23 | Profile and settings | N14, ST-01 to ST-27, N31 to N41 | partly: province, languages and what his crew sees are real (F23); log out, what waits, and phone modes with fine-tuning (F42 to F44). Left: the bio (operator) | Op, Phone | access log, sessions and passphrase with the Crisis session |
| M24 | PIN lock | N4, ON-20, ST-21, X-31 | built, switched off | Phone | operator go-ahead |
| M25 | Awards and votes | BM-26 to BM-28 | missing | Op | – |

Across every unit: builder notes ("OPEN-OPERATOR", "Δ125") come off member pages; the squashed START ONE button in Rooms is gone (F10).

## After the men

2. **Grootman:** proposal in `docs/proposals/grootman-design.md`. Approved on the 12 Dec terms (operator, 23 Dec 2026). Built after the men's screens, synthetic data only.
3. **Professionals:** profile, availability, questions, bookings, notes, referrals, pay view, supervision. The on-call desk and care thread stay with the Crisis session.
4. **Moderators:** shift hub, room tools, reports, appeals, second review, handover, wellbeing.
5. **Admin:** staff and roles, two-person approvals, audit views, content sign-off, sponsors, research console on synthetic totals.

## Rules this session works by

- Files owned by the Screens, Crisis and Integration sessions are not edited. A needed change there goes in the "Needs from others" list below.
- Before each unit: fetch `gemini/screens-build`, check for the same files, merge (never rebase).
- Migrations use numbers from `0060`, so they cannot clash with the Crisis branch (at `0048` today).

## Needs from others

- Crisis: M19, M20 and M21 above; which posts are held before others see them (GBV rule, 19 Oct).
- Operator: PIN lock on or off; the grootman details beyond the approved terms.
