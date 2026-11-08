# Harness v2: proposed changes (for the operator's approval, 29 Oct 2026)

**Status:** proposal only. Your harness text is unchanged. Nothing below applies until you say so.

**Limits:** the evidence is one run, the AI-helper proposal on 29 Oct. It wasn't a controlled comparison.

## What stays (it worked)
- **Reconstruction over inspection, plus the certificate strength per layer.**
- **The structural-ceiling verdict.** It just did its job: the second-opinion design didn't converge, and the harness said so rather than waving it through.
- **Limits first, confidence with reasons, no fabrication.**

## Proposed changes, each with its source and what this run showed

| # | Change | From | Evidence from this run |
|---|---|---|---|
| V1 | **Fresh agents do every verification pass.** Prosecution (Lens A) and cold read (Lens H) are run by a new agent that sees the document and the sources, never the writer's reasoning. This is your own "orchestrated edition" (§10), made the default | superpowers (subagent-driven development); agent-skills (doubt-driven development) | The writer's own fixed checks passed every time. Fresh prosecutors then found 3, 4, 2 and 2 serious defects in successive rounds. Among them: a 19 Oct decision the draft missed, the word-list gap, an unbuilt care route, and the demo "AI spend $0" rule |
| V2 | **Write the fixed checks before the draft (test-first for documents), and add a check for every real defect found (ratchet).** | superpowers (test-driven development); your repo's RT1 ratchet | 8 checks before drafting, 21 by the end. Each later check would have caught a real defect |
| V3 | **Keep going without waiting for "continue".** Log each judgement call as "Ruling: what, why, cost if wrong". Stop only for: irreversible actions; security; anything outside the session (push, publish, spend); §12 stops; LOCKED rules | superpowers | You asked for this on 29 Oct |
| V4 | **Only serious defects restart the count.** Minor ones are fixed in a batch and re-checked mechanically | agent-skills (stop on trivial findings) | Without this the loop never ends on judgement-heavy work. With it, the organiser half settled after one round |
| V5 | **If a unit draws new serious findings in two rounds running, stop patching and say why.** Name the coupling: what else the unit touches that keeps breaking. Then either split the unit or ask you | Your plateau ladder, sharpened | U5 changed and broke something new every round. It touches built code, two build checks, the clinical/operational separation, the law, cost and staffing all at once |
| V6 | **For code, "verified" means a test that failed first, then passes, run in the same message as the claim** | superpowers (verification before completion) | Not exercised in this run (no code written) |

## What's still unsolved
A fresh agent is the same kind of model as the writer, so it shares some blind spots. For the crisis path and anything clinical, a human reviewer (clinician, lawyer) stays the final check. Nothing here replaces that.
