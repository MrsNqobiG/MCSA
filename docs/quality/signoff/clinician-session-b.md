# For the clinician: calm tools and the spoken help lines (session B, 10 Nov 2026)

*Nothing here is signed. Session A keeps the crisis-path list in `clinician-crisis-path.md` (on its branch); these are the items session B added. Every value below is marked ⟦CLINICIAN-UNSIGNED⟧ in its file.*

| # | What | Where | What you decide |
|---|---|---|---|
| 1 | Box breathing: in 4, hold 4, out 4, hold 4; 1, 3 or 5 minutes, in whole rounds | `config/tools.v0.json` (from the Coping Toolkit spec, 24 Oct) | Keep these timings and lengths? |
| 2 | Cyclic sighing: in 2 s, a little more in 1 s, long breath out 6 s; 1, 3 or 5 minutes; "5 minutes is the length that was studied" | `config/tools.v0.json` | The spec gives the shape, not the seconds: are 2 + 1 + 6 right? |
| 3 | The safety line on every breathing tool: "If you feel dizzy, stop and breathe normally." and "This is a skill to steady yourself. It is not a replacement for help." | `config/tools.v0.json` | Keep the words? |
| 4 | After a tool: "Did that help?" Yes / A bit / Not really, and "Done. Well done for taking the time." Nothing is kept yet. | `config/tools.v0.json` | Keep the words? Should "Not really" offer anything (the spec's rule-based pro offer is not built)? |
| 5 | Evidence lines shown to him (Fincham 2023; Balban 2023), each with its level (moderate, early) | `config/tools.v0.json` | Are the summaries fair? |
| 6 | Read-aloud of the help card: each line's name, what it is for, and the number digit by digit, from the generated card's own words; a line the card marks "not yet checked by phone" is **not** read aloud. | `src/lib/access-prefs.js` `helpLinesScript`; `/access` | Is the spoken form right? Should the unchecked line be read with its warning instead of left out? |
| 7 | The private Firesides' house rules: no hate speech; never out anyone; no medical advice presented as fact; (LGBTQ+) no promotion of "conversion" practices | `config/firesides.v0.json` | Any rule to add for distress inside a Fireside? (The existing human-gated pre-sort and help route apply there as everywhere, once posting is wired.) |
