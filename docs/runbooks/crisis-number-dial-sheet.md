# Crisis-number verification — dialling sheet (§12.4)

**Purpose:** CLAUDE.md §12.4 is a hard stop. Before any crisis number is marked *verified* in the build — and before any real person uses the app — **a person dials the voice lines**, and **police and ambulance are checked against their official published source**. No number is ever typed from memory; the numbers below are copied verbatim from `docs/extracted/crisis-lines.json` (with the one label correction from `docs/extracted/overrides/crisis-lines.override.json`). The digits here must match that file exactly — if they don't, stop and re-read the file.

**Rules while you work (operator decisions, Phase 0 #9 / §12.4):**
- Only **a person** marks a line verified. Claude never does.
- On a **failed** check (dead, wrong service, or a number that doesn't match the official source), the operator **withdraws that one row at once** and tells no one it was ever there. The **other lines always stay**; the card can **never be empty**.
- Record the **source and date** beside each line. "Verified" with no source/date is not verified.
- Nothing in this sheet changes a number in the app. Fixing a number is a separate class-A loop that edits `crisis-lines.json` (or adds a `number`-free label override) and regenerates the card.

---

## A. Voice / text lines — a person contacts each one

| # | Line (as the card shows it) | Number (from source) | How | Reached? (live / recording / dead / wrong service) | What they said / heard | Date + time | Who dialled | Verified? (Y / N → withdraw) |
|---|---|---|---|---|---|---|---|---|
| 1 | SADAG Suicide Crisis Line | **0800 567 567** | Call | | | | | |
| 2 | Cipla Mental Health Helpline (via SADAG) ¹ | **0800 456 789** | Call | | | | | |
| 3 | SADAG WhatsApp | **076 882 2775** | WhatsApp (wa.me/27768822775) | | | | | |
| 4 | LifeLine | **0861 322 322** | Call | | | | | |

¹ **Label corrected, not the number.** The mock-up labels this "SADAG Mental Health Line"; SADAG's own emergency-numbers page lists `0800 456 789` as the **Cipla Mental Health Helpline** (override provenance: operator, 18 Sep 2026). The digits are not known to be wrong — the label was. Also: the card makes **no "24 hours / free" claim** for this line, because hours and cost were never confirmed. Confirm both by voice here before any such claim is restored.

## B. Emergency numbers — checked against the official published source (not tied up by dialling)

| # | Line | Number (from source) | Official source checked (name + URL) | Matches? (Y / N) | Date | Who checked |
|---|---|---|---|---|---|---|
| 5 | Police | **10111** | ⟦record the SAPS official source⟧ | | | |
| 6 | Ambulance | **10177** | ⟦record the official EMS / Dept of Health source⟧ | | | |

## C. Known gap — do not invent

- **GBV Command Centre.** `config/directory-sources.v0.json` calls this a crisis-tier line that belongs on the crisis card "after a human dial", but **it has no number in `docs/extracted/crisis-lines.json`** — so there is nothing to dial yet. ⟦NEEDS-SOURCE: the GBV Command Centre number, from an official source⟧. Obtaining it (official source + a dial) is a go-live gate (see `docs/quality/go-live-gates.md`, gate A3). No number may be added from memory or a search.

---

**When a line is verified:** record it in the build the proper way — a class-A loop that writes the source + date into the crisis-line provenance, with the dialled evidence. Until then, every one of these six stays **unverified** in the honesty report, exactly as it is today. Marking any of them verified without the voice check on this sheet is a §12 violation and a safety risk.
