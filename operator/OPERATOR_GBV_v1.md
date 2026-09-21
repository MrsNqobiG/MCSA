OPERATOR: GBV conversation addendum — v1 · 17 Sept 2026

This message comes from the operator, so it sits at precedence 1 under CLAUDE.md §1. It adds scope but does not weaken any [LOCKED] item. If anything below seems to weaken one, STOP (§12.5).

## Why
I want gender-based violence (GBV) conversations to exist in the prototype: a place where men can talk about it, and routing that works when they do. This is **added scope**, not a replacement. It must not delay or reorder M1 (crisis spine). If you're in the middle of a loop, finish it first.

## What the operator's assistant found (verify by re-deriving before relying on any of it)
1. **The mock-up has no GBV content.** The decoded bundle (template, JSX and all JS resources) contains zero matches for `GBV`, `gender-based`, `abuse`, `violen` and `428 428`. Its crisis card has six rows: SADAG Suicide Crisis Line, SADAG Mental Health Line, SADAG WhatsApp, LifeLine, Police ("Someone is in danger.") and Ambulance. None is a GBV line.
2. **The docs conflict on this.** `MCSA-Master-Decision-Record.docx` Step 11 lists a GBV line on the help path, tagged VERIFIED against "UX §6". That UX spec is **not** in `/docs`. CLAUDE.md §2 allows only numbers already rendered in the mock-up or design system. Do not resolve this conflict yourself; it is operator question Q1.
3. **Rules that already govern this, all in `/docs`:** MDR Step 8, "Block the harmful. Never block the hurting."; MDR Step 11, the duty-to-warn / mandatory-reporting interaction is an OPEN legal item; MDR Step 7, support-room membership can imply health status; CLAUDE.md M6, abuse ≠ distress and enforcement logic never touches a distress disclosure.

Note: the `.docx` files in `/docs` are real Word files, not markdown (CLAUDE.md line 39 is wrong about this). Read them with a docx parser. The research PDFs are real PDFs with no text layer, not ZIP files.

## Loops (each follows §6: SPEC → RED → BUILD → SELF-AUDIT → LEDGER)

**G0 — Reconcile (read-only, no code).**
- Re-extract the mock-up and re-run the search in finding 1.
- Search every `/docs` file for GBV, gender-based, abuse, violence and domestic.
- Output a table: file, location, quoted line, and what it governs.
- Then **STOP** and put Q1–Q5 to me. Do not start G1 until I answer.

**G1 — Lexicon categories (Tier 1, test-first).**
- Add three pre-sort categories to the versioned lexicon config:
  - `gbv_experiencing`: he is being harmed.
  - `gbv_witness`: someone close to him is being harmed.
  - `gbv_own_behaviour`: he is worried about harming someone.
- Mark the terms `⟦CLINICIAN-UNSIGNED⟧`.
- English seed terms must be plain and minimal. isiXhosa/isiZulu terms are `⟦NEEDS-SOURCE⟧`. Do not write vernacular idioms from memory.
- Tests first:
  - a hit **never blocks** a post;
  - a hit **never auto-reports** to anyone outside the platform;
  - a hit creates a human-review queue item and nothing else;
  - lexicon hits and GBV-room membership never reach the analytics store (checked by reading the DB directly);
  - audit entries contain no post content.

**G2 — Routing (Tier 1).**
- `gbv_experiencing` and `gbv_witness` hits go to the **distress** queue, never the enforcement queue.
- Any hit that also meets A7 Tier-1 criteria follows the existing Tier-1 path unchanged. Reachability never lowers the tier.
- `gbv_own_behaviour` gets a separate flag `legal-OPEN`. Its interim handling is Q3. Until I answer, it goes to human review only, with no automated action of any kind.
- The routing-card copy the man sees is **plain, not kasi**, just like crisis surfaces.
  - Draft it as `⟦COPY-UNREVIEWED⟧`.
  - Never use the word "flagged", and never show a tier (MDR Step 8).

**G3 — The room (Tier 2).**
- Add one support-orientation room through the existing room data. No new screen; it uses A10/A11/A18.
- Room name and description: propose two options and get approval (Q4).
- The report control is visible in the room and on every post.
- Pinned expert content slot: an empty placeholder with `⟦NEEDS-SOURCE⟧`. Do not invent resources, organisations or programmes.
- Stickers in this room: propose which sticker categories are allowed ([CC-DECIDES → APPROVAL]). A banter sticker landing on a disclosure is the failure to design out.

**G4 — Demo threads (Tier 2, demo data only).**
- Seed 1 short thread per approved persona (Q2), at most 4 replies each.
- Everything is synthetic, behind the visible "demo data" banner, and marked `⟦UNREVIEWED — needs GBV-sector + clinician review⟧`.
- Hard limits:
  - no graphic or specific description of violence;
  - no victim-blaming, even as a "bad example";
  - no real names, places, organisations or numbers;
  - no reply gives legal or clinical advice.
- Replies model peer support: believing him, staying with him, pointing to the help button. Label that reply style as operator JUDGMENT, not clinical guidance.
- One seeded post must trip G1/G2 so the demo shows the human-review routing end to end.

**G5 — Crisis card row (only after Q1 is answered).**
- If I approve a GBV row: copy the number from the MDR file programmatically. Never retype it.
- Render it with the verification-pending marker and add it to stop point §12.4 for a human re-dial.
- Keep the card ≤50 KB and working with JS off. Re-run `crisis-path`.
- If I decline, the card stays as the mock-up has it, and the existing Police row remains the "someone is in danger" route.

## Operator questions (ask at the end of G0; do not assume answers)
- **Q1:** Should a GBV line go on the crisis card? It would use the MDR's number with a verification-pending marker until a human dials it. Yes or no?
- **Q2:** Which personas get demo threads: experiencing, witness, own behaviour? Any combination.
- **Q3:** Until the lawyer answers, how should prototype `gbv_own_behaviour` disclosures be handled? Offer me options with trade-offs, not a recommendation dressed as a fact.
- **Q4:** Which room name and description?
- **Q5:** If `AGE_POLICY` = `INCLUDE_16_17`, can 16–17 accounts see or join this room?

## Report
Lead with limitations, as §0.2 requires. The report must include:
- per loop: REAL / STUBBED / FAKED-FOR-DEMO;
- every new `⟦…⟧` marker;
- a new Appendix blind-spot line: **"GBV lexicon, routing copy, demo threads and own-behaviour handling are unsigned by a clinician, a GBV-sector reviewer and a lawyer."**
