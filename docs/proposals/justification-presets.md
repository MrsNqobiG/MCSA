# Proposal — the justification checkpoint with preset reasons (H6) · for the operator

*Accessibility addendum v3.4, H6: "Propose whether a short list of preset reasons plus optional free text keeps the accountability value, and bring it to me — do not change the control on your own." Nothing here is built.*

## The control today

Every clinical view on `/expert` and every opening of `/review` or `/moderate` requires a typed reason, logged to the hash-chained audit log (`review.queue_viewed`, `moderate.queue_viewed`, ticket views). The reason's *hash* feeds the `justification_clustering` detector (one reused excuse across many decryptions is a signal). Typing it is a burden for a dyslexic or motor-impaired expert under the 120-second Tier-1 window; paste and dictation are not blocked (H5/F1b), which already helps.

## What is proposed

A `<select>` of **preset reasons** — written by the clinician and the operator, not the build — plus an optional free-text field, on the same form, with the same logging:

- Presets are short and specific, e.g. *Claiming this Tier-1 ticket* · *Follow-up on a ticket I claimed* · *Supervision review* · *Quality audit (scheduled)* · *Other (say what)*. The list is config (`config/justification-presets.v0.json`), versioned like the consent wordings, so the log records which preset version was chosen.
- Choosing *Other* requires the free text; choosing a preset makes it optional.
- The audit entry keeps what it keeps today (a reason string; hashed for the monitor) — a preset is logged as its id + version, so clustering still sees "everyone chose the same excuse" as a pattern.

## What it keeps, what it costs

- **Keeps:** a logged, human-stated reason for every access; the monitor's reused-reason signal (a preset used a thousand times clusters just like a typed phrase would; the detector's `maxDistinctRatio` may need re-tuning by a human and is recorded if it changes).
- **Costs:** a preset is easier to click through without thought than a sentence is to type. The accountability value comes from the *log and the review of it*, not from the typing — but that is the clinical/ethical judgement the operator asked to make, not the build.

## Decision requested

1. Whether presets are acceptable at all for the Tier-1 claim path (the time-pressured case) — and whether "Claiming this Tier-1 ticket" should be pre-selected there.
2. Who writes the preset list (clinician), and whether *Other* stays.
3. Whether a preset chosen more than N times in an hour by one actor should raise an investigative alert (a config number, human-set).
