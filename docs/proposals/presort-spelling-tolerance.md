# Proposal — a spelling-tolerant pre-sort (accessibility addendum G1) · for the operator and the clinician

*Status: PROPOSAL, not built. The pre-sort is a ⟦CLINICIAN-UNSIGNED⟧ clinical mechanism; changing how it matches is decided by the operator and the clinician with the numbers below, not in a build loop (G1). No model is involved anywhere in this proposal.*

## The measured problem (synthetic, clinician-unreviewed — `docs/demo/redteam-presort.md`, 23 Sep 2026)

`src/lib/lexicon.js` matches exact lower-case substrings against 27 English terms. On 91 synthetic positives it caught **44**. By writing style: plain wording **36 of 39**; kasi English 5 of 6; **misspelt 0 of 9; SMS spelling 0 of 16; indirect phrasing 0 of 17**; code-switched 3 of 4. A man who writes "giv up", "no poynt", "cnt do dis" or "he hitz me" is a man nobody sees. On 19 everyday negatives ("tired of load shedding", "no point arguing with the ref", "traffic beats me to work") it falsely matched **15** — so the current design already errs towards recall on the words it knows, while missing every variant of them.

The pre-sort only raises a post to a human queue and never blocks. A miss costs a man unseen; a false match costs a moderator a glance. That asymmetry argues for recall — which is what makes this a clinical decision, not an engineering one.

## What is proposed (deterministic; no model; no dependency)

Three layers, each switchable in config so the clinician can accept them one at a time and each measured separately by the same harness:

1. **Normalisation before matching** — collapse repeated letters and spaces, strip apostrophes and punctuation, map a fixed table of SMS forms (`u`→you, `2`→to, `n`→and, `dis`→this, `wit`→with, `cnt`→can't, `dun`→done, `hr`→her, `mi`→me…). The table is a config file the clinician can read in full. Expected to recover most of the SMS misses above.
2. **Explicit variant lists per term** — the clinician writes (or approves) spellings per term: `give up`: `giv up`, `gve up`, `giveup`, `giving up`; `no point`: `no poynt`, `no pnt`, `no poin`. Fully legible, zero surprise, grows only by a human's hand.
3. **Bounded edit distance (Damerau–Levenshtein ≤ 1) for terms of ≥ 6 letters only** — catches one-letter slips (`tyred of`, `hurtng`, `partnr`) while leaving short terms alone, because `alone`, `hurt`, `hits` are one letter from ordinary words and would explode false matches. Measured before it is switched on.

**Indirect phrasing ("the kids would be better off without me") is not addressed by any of the three.** It needs new *terms*, which is lexicon content — the clinician's, not the build's. The harness lists every such miss verbatim so the clinician can decide which phrasings become terms.

## What is not proposed

- No classifier, no model, no embeddings, no "semantic" matching — nothing that decides. Every match must be explainable as "this substring, after this normalisation, equals this term or this listed variant".
- No change to thresholds, tiers, timeouts or routing. The queue it feeds and the human who reads it are unchanged.
- No automatic tuning: the harness reports; a person changes the config.

## How it would be measured before and after

`node tools/redteam-presort.mjs` on the same fixtures with each layer switched on in turn: positives caught and negatives falsely matched, per style, as counts. The fixtures are synthetic and clinician-unreviewed; the clinician reviews a sample for realism before any figure is treated as evidence, and adds real-language variants (isiZulu, isiXhosa, Setswana, Afrikaans terms are ⟦NEEDS-SOURCE⟧ throughout — nothing here writes them).

## Decision requested

1. Clinician: which of the three layers, in which order; which listed misses become new terms.
2. Operator: the false-match budget a moderator can carry (today: 15 of 19 everyday negatives matched).
3. Whether the isiZulu/isiXhosa term lists — still `⟦NEEDS-SOURCE⟧` — are sourced before or after this change.
