# Roles walkthrough, 10 Nov 2026 (session C, `build/screens`, MODE C)

For each account role: every screen it reaches and what each control really does, with the spec that proves it. Read
from the code on `build/screens` after L616. "Unit" = `tests/unit/wire-screens.test.ts` (the design's own Component
driven through `wire()` with a recording host); "Tier-1" = real database; "E2E" = Playwright on the production build.

## Limits first

- **The browser specs written by session C (`screens-*.spec.ts`) had not run when this was written.** They run in the end regression (`sc2`); its result is in `BUILD_LEDGER.md` and `C:\Users\nqobi\Projects\mcsa-sC-status.txt`.
- Synthetic demo accounts only. Nothing here was walked by a person on a phone.
- **Admin:** the security branch's admin screens (`build/post-demo-security`, S1–S6) are not merged here; this file lists only what an admin can do on this branch.
- **Grootman (A25):** waits for the operator's approved design (CLAUDE.md §12.6). Not built.
- **Not built, waiting for the operator:** challenges (MJ-25 to MJ-29: who may start one is undecided), crews and huddles; the composer's feeling pick (health information: recommended to save it as a check-in, which changes crisis behaviour); W8 Saved (proposal); A13 map (design below).

## Member

| Screen | Control → what it does | Proof |
|---|---|---|
| A0–A3 onboarding | Get started, consent ticks and switches, handle + passphrase, recovery codes, "Describe your avatar" | `onboarding.spec.ts`, `avatar-describe.spec.ts`, `consent-session-race.spec.ts` |
| A4 Home | Real posts above demo ones; Respect / Solidarity saved; Report files to moderators; Ask for a rally; Sticker → A6; a post he wrote as Room / Public / Trusted reaches only those men | `reactions-membership.spec.ts`, `reports.spec.ts`, `rally.spec.ts`; Tier-1 `post-visibility.test.ts` |
| A5 Composer | Share saves the post with his room and **his visibility pick** (Room default); rally request toggle; routing card on heavy words. Feeling pick: stays on the phone (waiting for the operator) | Unit "A5"; Tier-1 `post-visibility.test.ts` |
| A6 Stickers | On a real post the sticker (tab's category + number) is saved, one per man per post; the Better Man Journey room keeps its allowed set; "Recently used" is his own; on a demo post nothing is sent | Unit "W7"; Tier-1 `stickers.test.ts`; E2E `screens-stickers.spec.ts` |
| A7 / A8 Help | Numbers first; "I'm not safe right now" raises a consented ticket | `crisis-path.spec.ts`, `help-not-safe.spec.ts` (unchanged by session C) |
| A9 Check-in | Mood saved, field-encrypted, consent-gated; the heaviest face opens help | `privacy-checkin.spec.ts`, `heavy-tap-help.spec.ts` (unchanged) |
| A10 Room | Real posts; send; JOIN pill; Report; **Resources tab: this week's Fireside, the rules, the pins** | `reactions-membership.spec.ts`; Unit "Firesides on the phone"; Tier-1 `firesides-community.test.ts` |
| A11 Rooms | The design's rooms + the Better Man Journey room + **rooms opened from approved requests**; **START ONE** → the Fireside request form and his requests' status | Unit "Firesides on the phone"; E2E `screens-firesides.spec.ts` |
| A12 Rally | Real rally: words, **Solidarity saved**; a rally outside his feed shows its own post | Unit "W4"; `rally.spec.ts` |
| A14 Profile | **His rooms** (never a private Fireside or the sensitive room) and **his counts** ("—" if not known) | Unit "W2" |
| A15 Member | A real man: handle, open-room posts the phone holds, **the rooms he chose to show** (server); Message opens a real thread; **Report sends his handle**; a demo person: notice, nothing filed; a man who blocked him: not found | Unit "W3", "W6 A15"; Tier-1 `room-prefs.test.ts` |
| A16 Search | **Filters on the phone**: rooms, verified experts, tracks, real posts and their authors; never the sensitive room or a Fireside; "Nothing matches" in words; nothing sent while typing | Unit `search.test.ts`; E2E `screens-search.spec.ts` |
| A18 Room settings | **Notify me** (gates that room's notifications), **Show this room on my profile**, **check-in colour (off by default; nobody's colour is shown to others yet)**, saved per room; "Let members message me" saves nothing and says why; Leave / Join | Tier-1 `room-prefs.test.ts`; Unit "W6"; E2E `screens-room-settings.spec.ts`, `switch-role.spec.ts` |
| A19–A21 DMs | Earned unlock, threads, send, block, report | `dm.spec.ts` (unchanged) |
| A22–A24 Experts | Real verified experts; Message; **Book from his real next five days, taken and too-soon times off**; Confirm books the moment shown | Tier-1 `booking-availability.test.ts`; Unit "A24"; E2E `bookings.spec.ts` |
| A26 Notifications | His real lines; Mark all read | `notifications-learn.spec.ts` (unchanged) |
| S1 Settings | **Language kept on this phone**, wiped at log-out; Log out | Unit "W5" |
| S2 Privacy | Consent switches recorded; download; delete. The export now carries `roomSettings` and `stickers` | Tier-1 `room-prefs.test.ts`, `stickers.test.ts` |
| L1 / L2 Learn | Progress saved | `notifications-learn.spec.ts` (unchanged) |
| /firesides | Private Firesides: consent first, post, leave (session B, L407/L415) | `firesides.spec.ts` |

## Expert

| Screen | What it does | Proof |
|---|---|---|
| E1–E3 | Sign-up as a professional, credentials upload, verification status wall | `expert-onboarding.spec.ts`, `staff-authz.spec.ts` |
| /expert | The real claim view: crisis queue (paged, session A L301), bookings confirm/decline, on-call | `expert-queue-paging.spec.ts`, `bookings.spec.ts`, `expert-view-claimed.spec.ts` |
| E4 in the phone | On-call switch real; **queue items open /expert**; **"Session" opens the real DM thread of his next booking**, or says the member has not written yet (staff never write first) | Unit "Staff views" |
| E5 in the phone | The design's sample (its name, time and note are fixed design text; a seam is requested) | — |
| A6 | Experts never send stickers: the server refuses (403), the phone says why | Tier-1 `stickers.test.ts`; E2E `screens-stickers.spec.ts` |
| Pins | A verified expert pins a resource in an open room (API `POST /api/rooms/:id/pins`) | Tier-1 `firesides-community.test.ts` |

## Moderator

| Screen | What it does | Proof |
|---|---|---|
| /moderate | Reports (keep / remove with a note), rally requests, rally words; **Fireside requests: approve (naming the moderator who holds it) or decline with a note he reads**; **Rooms you hold: rules, pins, the weekly Fireside** | `reports.spec.ts`, `rally.spec.ts`; Tier-1 `firesides-community.test.ts` |
| /review | The distress queue (separate from enforcement) | `crisis-path.spec.ts`, `two-queues` audit |
| D1–D3 in the phone | **Counts, queue items and rally decisions open /moderate; escalation opens /review**; the pages check the role on the server | Unit "Staff views" |
| Room-moderator powers per Fireside | Rules, pins and the weekly Fireside only for rooms he holds (an admin: every held room); one-room timeouts and auto-filters: not built | Tier-1 `firesides-community.test.ts` |

## Admin

Everything a moderator can do on `/moderate` (every held room). The security branch's admin screens are not on this branch.

## A13 map: the design to build (not built)

The design's dots are drawn into the mock-up, and "majita who checked in this week" crosses the clinical store (check-ins) with the operational store (his province), which one login may never read together. Recommended:
1. migration: `profiles.province` (opt-in, one of the nine; picked in S1);
2. de-identify at capture: when a check-in arrives, add 1 to `analytics.checkins_by_province_week (province, iso_week)`; no account id, nothing else (class A: the check-in path);
3. `GET /api/map`: rows with fewer than 10 are hidden, counts rounded to 5, "no worst province" (Screens List A13);
4. a generator seam (session B) to draw the dots from data.
