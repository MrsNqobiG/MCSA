# Screens and look: status (6 Dec 2026, cloud session session_017LfS5sDkBbHdUzR7vrUuZ2) — RESUMED by the operator ("go")
**L656 pushed:** `wip/privacy-wipe-together` @ `16c7155` (8 operator answers of 1 Dec + gate-6 fixes). Nothing gated clean yet. Pre-gate 91% tool score waits for the §12.3 install approval (Stryker, semgrep, coverage); browser re-run in progress.
**UI/UX AUDIT (operator 6 Dec "peak mastery"), full text: `docs/design/ui-audit-2026-12-06.md` on `claude/journeys-dec1`.** No LOCKED rule needs changing ("Match the website" already superseded flat/no-shadow for the app; help and crisis stay plain).
Ranked worst first:
1. 13 native pages (/signin, /recover, /access, /tools, /journal, /goals, /firesides, /directory + 5 staff pages) have no website look at all: plain system styling, blue underlined links.
2. Typography breaks: A26 title breaks mid-word, A5 room chips break mid-word. Fix in the kit (fluid scale, no mid-word breaks).
3. No feedback layer anywhere: press/focus states, eased screen changes, loading/empty/error/success states.
4. A20 Conversation, A19, A26, A17: dead empty space, cramped Report/Block, text-only empty states.
5. Consent cards (A2b, S2): letter "icons" read as placeholders. 6. Onboarding A1/A3 mostly empty. 7. Staff in-phone screens dense. 8. Dark theme fine (help/crisis plain by rule). 9. Demo chips compete with titles. 10. A13, A17, A25 still demo.
Plan, small units, non-crisis bar (tests + checks + one reviewer): U1 kit (type, spacing, icons, states) → U2 native pages → U3 A20/A19/A26/A17 → U4 consent cards → U5 onboarding → U6 staff → U7 Best-experience motion + opt-in sound (2-3 screens first for the operator). Before/after shots each.
Order: privacy bundle toward its gate first (crisis-first), the design units alongside where they do not touch the same files.
- Screens fully working: 29 of 40. Journeys `claude/journeys-dec1` @ latest; combined branch to be refreshed after the privacy gate.
- For Crisis: deletion-line swap and anonymous-copy notes as in the 1 Dec entry (unchanged).
