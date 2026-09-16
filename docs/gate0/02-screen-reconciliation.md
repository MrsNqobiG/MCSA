# Gate 0.2 — Screen reconciliation

Ground truth: `docs/extracted/screen-index.json` (37 `startScreen` keys · 39 panel-index rows · 40 labelled markup blocks) reconciled against `docs/converted/MCSA-Journey-Logic.md` NODEs (A1–A14, B1–B4, C1–C4). **Screen codes and NODE codes are different numbering systems that happen to share prefixes — they do NOT align 1:1.** Mismatches are flagged, not resolved (CLAUDE.md §3.2).

## The table

| Screen | state id | `startScreen` key | Index row | Journey NODE(s) | Notes / flags |
|---|---|---|---|---|---|
| A0 Landing | landing | ✓ | ✓ | A1 Arrival | cached, data-light, no account |
| A1 Role fork | role | ✓ | ✓ | B1 Role fork | member vs professional |
| A2 Informed consent (POPIA) | popia | ✓ | ✓ | A4 Consent | ⚑ screen A2 ↔ NODE A4 (numbering mismatch) |
| A2b Your data, your call | consent | ✓ | ✓ | A4 Consent | granular per-purpose switches after the s11/s18 notice |
| A3 Avatar builder | avatar | ✓ | ✓ | A3 Avatar & aspiration | recipe only, no image upload |
| A4 Home feed | home | ✓ | ✓ | A5 Feed ordering | ⚑ A4 ↔ NODE A5; deterministic ordering, DENY engagement ranking |
| A5 Composer + routing | composer | ✓ | ✓ | A6 Posting & screening → A7 | lexicon pre-sort card in mock-up (`LEX`, 9 phrases, unsigned) |
| A6 Sticker picker | sticker (overlay) | via `startOverlay` | ✓ | A9 Recognition | members/mods only; experts never send stickers |
| A7 Crisis routing | crisis | ✓ | ✓ | A7 Crisis severity | ✓ codes align; 4 intent buttons, all → A8 |
| A8 Help | help | ✓ | ✓ | A8 Help button | ✓ align; renders the 6 cached lines; offline path |
| A9 Daily check-in | checkin (overlay) | via `startOverlay` | ✓ | A10 Daily check-in | ⚑ A9 ↔ NODE A10; distress → NODE A7 |
| A10 Room | room | ✓ | ✓ | A6 (posting applies) | support-room membership = health-adjacent (analytics wall) |
| A11 Room discovery | rooms | ✓ | ✓ | — | no dedicated NODE; MDR step 7 governs |
| A12 Rally moment | rally | ✓ | ✓ | — ⚑ | no journey NODE; mock-up (incl. `rallyTiming` pre/post/tiered + request flow) is sole authority ⟦NEEDS-SOURCE: rally rules beyond mock-up⟧ |
| A13 Brotherhood map | map | ✓ | ✓ | — ⚑ | province-level dots; no NODE; data source for dots unspecified → 03 matrix |
| A14 Profile | profile | ✓ | ✓ | A2, A3 | own profile |
| A15 Member profile | member | ✓ | ✓ | A2 | pseudonymous view of another member |
| A16 Search | search | ✓ | ✓ | — | utility; no NODE |
| A17 Saved | saved | ✓ | ✓ | — | utility; no NODE |
| A18 Room settings | roomSettings | ✓ | ✓ | — | member-side room controls |
| A19 Inbox | dms | ✓ | ✓ | A11 DMs | `dmUnlocked=true` default |
| A20 Conversation | dm | ✓ | ✓ | A11 DMs | report control + crisis floor in-thread |
| A21 DM locked | — ⚑ | — (via `dmUnlocked=false`) | — ⚑ | A11 DMs | markup-only block; the earned-unlock wall; no key, no index row |
| A22 Find an expert | experts | ✓ | ✓ | B4 + type 7 matching | rules-based matching, no profiling |
| A23 Expert profile | expertProfile | ✓ | ✓ | B4 | |
| A24 Book a session | book | ✓ | ✓ | B4 | |
| A25 My grootman | bigbro | ✓ | ✓ | A14 Mentorship ⚑ | design gap — §12.6 stop before build; mentor never handles crisis alone → NODE A7 |
| A26 Notifications | notifs | ✓ | ✓ | — | no NODE |
| L1 Learn | learn | ✓ | ✓ | A12 Learning | download-once, offline-complete |
| L2 Lesson | lesson | ✓ | ✓ | A12 Learning | |
| S1 Settings | settings | ✓ | ✓ | C3 (s24 deletion entry) | s23/s24 rights live here + S2 |
| S2 Privacy centre | privacy | ✓ | ✓ | A4, C3 | IO contact, Regulator complaint, retention-pending note (§5) |
| E1 Professional onboarding | pro1 | ✓ | ✓ | B1→B2 | pending state begins |
| E2 Verify credentials | pro2 | ✓ | ✓ | B2, B3 | upload → human verification only |
| E3 Verification status | pro3 | ✓ | ✓ | B2, B3 | pending wall: no user contact |
| E4 Expert dashboard | expert | ✓ | ✓ | B4 | Tier-1 claim view (M1) |
| E5 Session thread | session | ✓ | ✓ | B4 + type 8 | expert→user thread |
| D1 Room health | health | ✓ | ✓ | Part C | desktop-only per mock-up brief panel |
| D2 Moderator queue | mod | ✓ | ✓ | A6 + M6 | ⚑ two-queue separation (abuse ≠ distress) is M6 build logic, one mock screen |
| D3 Escalation | escalation | ✓ | ✓ | A7, C1 | privileged path, justification checkpoints |

Prototype props (canvas controls, not app features): `startScreen` (37 keys), `startOverlay` (`checkin`/`sticker`), `boardMode` ⚑ (canvas presentation toggle — **not** an app feature; do not build), `dmUnlocked` (A19↔A21 variant), `rallyTiming` (`pre`/`post`/`tiered` — real product behaviour to build).

## Mismatches & gaps (flagged, unresolved)

1. **Screen-code ↔ NODE-code numbering diverges** from A2 onward (consent screens ↔ NODE A4; feed ↔ A5; check-in ↔ A10). Every cross-reference in build specs must therefore cite both explicitly ("screen A9 / NODE A10"), never assume alignment.
2. **NODE A13 Webinars has no screen anywhere in the mock-up.** Data-Lifecycle type 9 covers its data. Not in scope for the prototype unless the operator says otherwise ⟦NEEDS-SOURCE: awaiting Build Plan cut list⟧.
3. **Sign-in/recovery has neither screen nor NODE** (NODE A2 assumes an account exists). Designed fresh in `04-signin-recovery-design.md` — a real mock-up gap, acknowledged in CLAUDE.md Appendix #2.
4. **A21** exists only as markup (no key, no index row) — it is a state of A19, and will be built as such.
5. **A12 Rally, A13 Map, A16 Search, A17 Saved, A26 Notifications have no journey NODEs** — the mock-up is their only authority; behavioural questions beyond what it shows are `⟦NEEDS-SOURCE⟧`.
6. **NODE C4 ops resilience** (number re-verification cadence, load-shedding roster protocol) has no screen and is an operations item — carried to the final report, not silently dropped.
