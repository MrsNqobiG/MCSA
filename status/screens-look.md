# Screens and look: status (8 Dec 2026, cloud session session_017LfS5sDkBbHdUzR7vrUuZ2) — RESUMED (operator: "resume the build too"); consent screens + design
**Now:** `claude/journeys-dec1` @ `64a6d03`. U3 done (below). Next: U5 onboarding A1/A3. Foundations keep first call.
**Handed over (operator 6 Dec: "Crisis and security"):** `wip/privacy-wipe-together` @ `23633aa`, left as pushed; handover note sent to Crisis (gate 7 not run; help-request mutation 84.1%, third run unmeasured; device-wipe/private-store/grootman unmeasured; semgrep + coverage not installed here).
**Design units, `claude/journeys-dec1` @ `6ded269`** (non-crisis: tests + checks + one reviewer):
- U1a–c: no mid-word breaks (measured, 375 + 320 px); press feedback on rows and picks; screens ease in (never in Battery saver, Calm screen, reduced motion, help or crisis). Reviewer BLOCK fixed. Slip: U1b committed with 3 red unit tests; fixed in U1c.
- U2a/b/d: eight native pages in the website look via one page shell; help link stays plain. /goals, /journal wait for the privacy merge; /expert, /review are Crisis's.
- **U4 (new):** A2b consent cards and S2 privacy switches: an icon per purpose instead of a bare letter, and "On"/"Off" in words beside each switch (state never by colour alone). Consent wording byte-identical (guarded). Reviewer (sonnet): PASS; its S2 nit done in U4b. vitest 1442 pass, e2e 75 pass, audit:all green.
- **U3 (new):** A19 Inbox, A20 Conversation, A26 Notifications, A17 Saved: no more blank cards. An empty list says so, with the next step only where one exists (Show all / Find a room); A20 Report + Block on their own row, equal, always visible; messages sit by the message box. Wording COPY-UNREVIEWED in copy-overrides. Reviewer PASS; fixes done. LISTED: a real thread that fails to load shows blank, no error (pre-existing).
- **Speed (operator "coolio"):** opt-in `--workers N` mutation runs (1.3x here, 127/127 mutants identical); local build skip (my slip: it missed config/ once, fixed and recorded).
- OPEN for operator/lawyer: A2b's "What each one means" link goes nowhere (same in the mock-up); left as is.
**Better Man queue (after the privacy gate):** 1–5, 7–10 in Better Man; 6 (sleep course) under Courses. CLINICIAN-UNSIGNED; crisis-path items excluded.
- Screens fully working: 29 of 40 (unchanged; design units restyle, they don't change what works).
