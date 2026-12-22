# Foundations doc: review verdict (29 Oct 2026)

**Verdict: STRUCTURAL CEILING.** The perfecting loop reached its cap (10 rounds + 1 grace round) without three clean passes in a row. The doc is delivered as **BEST-ACHIEVED** ("MCSA Foundations: Mission, Vision, Values & Loops", rev 87). It is usable and accurate as far as it has been checked. The items below are what stands between it and an ACCEPT.

## How the loop ran
| Round | Pass | Result | What it found |
|---|---|---|---|
| 1 | Checklist | Defects (7) | Stale status, "draft" labels, stale goal text, caption count, findings not marked resolved, log order, team boards not opt-in |
| 2 | Checklist | Defect (1) | Arrival features missing from the trace |
| 3 | Checklist | Defect (1) | 9 decided features missing from the trace |
| 4 | Checklist | Defect (1) | Courtesy (H17, decided mid-loop) not in the values |
| 5 | Checklist | Defect (1) | Decisions log missing the 29 Oct changes |
| 6 | Checklist | **Clean** | — (then the operator restored the 25 Oct challenge scoring; fixes landed) |
| 7 | Prosecution | Defects (2) | Two wrong dates |
| 8 | Checklist | **Clean** | — |
| 9 | Prosecution | Defects (2) | Grootmen "for life" (dropped by operator); reflective rounds not marked opt-in |
| 10 | Checklist | **Clean** | — (new check: benefit wording vs the record) |
| 11 (grace) | Prosecution | Defect (1) | Scope line claimed the engineering checklists were traced; fixed to say what was actually traced |

The cold-read pass never ran. Several defects came from decisions made during the loop (the tour, courtesy, the challenge reversal); each new decision correctly reopened the doc.

## What's missing, by location

### 1. Engineering checklists not traced (status "Scope" line; section 7)
- **DONE after the verdict (29 Oct):** section 7 now has an engineering trace. It covers 19 items from the Backend, Security & Safety Spec and the known gaps, each with what it protects, its goal and its status as of the 2 Oct copy. Three statuses are marked as inferred. **New finding C8:** half of the open or not-built items (6 of 12) guard Step up, the crisis path, so crisis-path guarantees come first in the build order. This work has not been through the review loop.
- **Gap type: coupling.** Tracing them touches the trace table, the findings and the stack column together, which is more than one bite-size change.
- **Tried:** the audit traced features, Screen Inventory v1 headings and the 38 server routes. Only finding C7 touches the stack.
- **Escalation packet:** list every item from the engineering checklists already in the project:
  - duplicate offline writes (DG1) and the two-tab race (DG2);
  - six-store write consistency;
  - crisis-flood protection, WAF and API versioning for cached offline clients;
  - clock skew, dead-letter queue, key store (KMS) and rollback plan;
  - real-time chat and voice, and push notifications.

  Give each one a loop step or foundation, a goal, and its build status. A fresh session can do this from the project docs alone.

### 2. Screen & Journey Inventory v2 not re-read (section 7 limits)
- **DONE after the verdict (29 Oct), by a separate agent:** it read all **524** entries (the record says 523; journey 2 has 46, not 45) and classed each one: **393 map** to a traced feature, **79 map to a superseded decision**, **43 are outliers** (map to nothing traced), **9 unclear**. Counts recomputed by script from its output file; the individual classes were not each re-checked by me (confidence: medium).
- **What it found:** about 25 entries still say OPEN for things since decided; merges that name no surviving screen; and decided features with **no screen at all**: the Today card, challenges, Your week, coping tools, the Pros part of Better Man, "Make it work better for me", "Show me around", "Try this too", the brother's fund, Flexes and huddles, share-into-journal, USSD.
- **Still to do:** update the inventory itself (operator's call when; see open items).
- **Gap type: capability (time and context).** It has 523 entries; the audit worked at feature level.
- **Escalation packet:** read the v2 inventory (Claude Doc, 20 Oct) entry by entry and confirm each screen maps to a traced feature. Flag any screen that maps to none (an outlier) or to a superseded decision.

### 3. The judgement layer is unchecked by anyone outside (whole doc; section 8 story)
- **PARTLY DONE after the verdict (29 Oct):** a fresh agent, given only the doc's text, read it as an outsider. I checked each quote it raised against the doc, then:
  - **fixed** (rev 105–110): a misleading "Draft words" header, stale section-number references, dates on the audit and the record, the R17 exception named in the status line, the avatar's lawyer check in finding C5;
  - **dismissed on evidence:** the R16 history in C6, paid extras vs free, the survey rate, internal jargon (the doc is internal);
  - **for the operator** (his words or his call): the story says "with a human on the other side" and describes the brotherhood in the present tense while its backend isn't built; grootman award voting vs "no man is ever ranked"; whether the story should say each man's Man Power total stays private.
  - **Second cold read (rev 116, fresh agent):** 3 real defects fixed by Claude (Step-up wording, the Spider 2.0 source, the R17 exception named under the story) and 1 reworded by the operator (the Man Power promise), rev 118–122. Everything else was dismissed on evidence. The checks pass 11/11 at rev 122.
  - **Limit:** the reader was another instance of the same model, so this restores a fresh context, not an independent judge. A person outside the work (the partner or a judge-like reader) is still the real check.
- **Gap type: self-verification.** The wording and "does the story feel right" passed disciplined self-review only. The cold-read pass never ran, and the same model wrote and reviewed it.
- **Escalation packet:** have a person who hasn't seen this work read the doc as its audience: the partner, a judge-like reader, or a fresh model chat given only the doc. Ask them: does the loop make sense on first read? Is anything an outlier? Would you trust the honesty note?

## Residual defects in the BEST-ACHIEVED doc
- None known beyond items 1–3. Every defect found in rounds 1–11 was fixed and re-checked against the live doc.

## Certificate strength, per layer
- **Mechanical layer** (labels, counts, dates, trace coverage of 55 decided features, goals and measures, log order, benefit wording vs the record): **verified by reconstruction**, by script against the live doc (rev 85) and the decision record. The 2 fixes since then (rev 86–87) were re-read.
- **Judgement layer** (story, wording, coherence as a whole): **passed disciplined self-review; not externally judged.**

## Open items that are the operator's to decide (not defects)
- Caps (clinical lead); report period; launch dates.
- *Answered 29 Oct:* grootman awards are chosen the same way as huddle awards; brother's fund nominations are private (a brother, or he asks for himself; only staff see it). Man Power now only counts toward Fireside challenges.
- *Answered 29 Oct (rev 113–116):* a "Status today" line under the story; "and only he sees his Man Power total" added to the promise; grootman awards become "most likely to" awards (one each, no winner) plus opt-in monthly huddle awards; inventory v2 updated before the build.
- *Decided 29 Oct and logged in the doc (rev 111):* G5 = first-time help-seekers; challenge ties are a draw; tour group counts and one-stop replay yes; challenge walkthrough placement kept.
