# MCSA repo safety scan, usefulness and Laya triage proposal (27 Oct 2026)

**Operator request (27 Oct):** scan every repo shared in the chat for safety and security; say what the new ones are useful for; assess whether Laya can be used in emergency triage and how to make it "100% accurate"; use OSSU to learn what a top-of-the-range app needs.
**Operator answers:** "the layer repo" = **Laya**; treat Laya for triage as **a written proposal only** (the crisis-path lock stays until the operator and a clinician sign off); next audit = **Foundations coherence** (separate step).

## Limitations, read first
- **Static scan only.** I cloned each repo (shallow, latest commit, no install, no build, nothing run) and read the code. Running code can behave differently from how it reads.
- **Tools:** gitleaks 8.28.0 (secrets), osv-scanner 2.2.2 (known vulnerabilities in lockfiles), and my own pattern scan (install hooks, `curl | sh`, eval, child processes, telemetry, hidden Unicode, prompt-injection phrases, pickle loading, risky CI triggers). Pattern hits are noisy; I hand-checked the ones that matter. semgrep is installed but **not run** yet.
- **Lockfile vulnerabilities belong to each repo's whole dev toolchain**, not only to what would ship in MCSA. Only a package we actually add matters to us, and it must be re-scanned at the version we pin.
- **github.com/topics/claude-design is a list of 122 repos, not a repo.** I scanned the **top 5 by stars** only (listed below). The other 117 are not scanned.
- **Archify** was cloned earlier at commit 81c6be8 and is re-scanned here at that commit.
- **Nothing here is a pen test of MCSA.** It is a check of other people's code before we touch it.
- **Confidence:** high on what the code says (each finding quotes a file and line); medium on usefulness (judgement); Laya numbers are the project's own, **not reproduced by me**.

## Commits scanned
| Repo | Commit | Licence |
|---|---|---|
| ossu/computer-science | 33d44a4 (13 Jul 2026) | MIT |
| pbakaus/impeccable | d34c87e (27 Oct 2026) | Apache-2.0 |
| shader-effects-inc/shaders | eb3df5c (21 Oct 2026) | MIT (+ paid "Pro") |
| NandhaKishorM/laya | b9fe351 (26 Oct 2026) | Apache-2.0 |
| tt-a1i/archify | 81c6be8 | Apache-2.0 / MIT |
| nexu-io/open-design | b7c5dd6 | Apache-2.0 |
| OpenCoworkAI/open-codesign | 4cf3393 | MIT |
| JimLiu/baoyu-design | 6530033 | MIT |
| VoltAgent/awesome-claude-design | 8f746b5 | MIT |
| bergside/awesome-design-skills | f631a09 | MIT |

## Results at a glance
| Repo | Secrets | Known vulns (lockfiles) | Malicious-looking code | Main safety issue for MCSA | Verdict |
|---|---|---|---|---|---|
| OSSU | 0 | none (no code) | none | none | **Safe** (a reading list) |
| impeccable | 0 | 23 high, 2 critical groups (dev tooling, e.g. Rust `zip` 2.4.2, `proxy-addr`) | none found | Downloads a native engine binary; it is sha256-checked, but checksum and binary come from the same publisher. `npx impeccable install` runs code from npm | **Usable as a design tool on the laptop, not in the app** |
| shaders | 0 | 60 high, 4 critical groups (mostly build/test tooling) | none found | **Telemetry on by default** (below). WebGPU only; renders nothing where WebGPU is missing. Google Fonts fetch if its font features are used | **Not in MCSA as is.** Only with telemetry off, a static fallback, and §12.3 approval |
| Laya | 0 | 1 medium, 3 low (+ unscored) | none found | Weights are `safetensors` (no pickle) from `convaiinnovations/*` on Hugging Face; revision can be pinned. **A third-party mirror exists (`aaroncool9/laya`)**: never use it. Heavy deps (torch, transformers) | **Proposal only for crisis use** (section 5). Roadmap for moderators' reports queue unchanged |
| Archify | 1 hit = **false positive** (an IndexNow key, public by design) | 6 high groups (vite, sharp, undici, zod, etc.) | none found | Update check to `tt-a1i.github.io` (disable with `ARCHIFY_UPDATE_CHECK_DISABLED=1`) | Unchanged: §12 decision |
| open-design | 115 hits, **all false positives** (test strings, a public OAuth client ID, a public invite link) | 90 high, 6 critical groups (incl. `next` 16.2.6, `proxy-addr`) | none found | **Analytics on by default (PostHog, Langfuse); "safety and reliability telemetry" cannot be switched off** (its PRIVACY.md). `postinstall` script; `curl … \| sh` installer | **Don't install** |
| open-codesign | 0 | 35 high, 1 critical (`tar` 7.5.13) | none found | PostHog; Electron app | **Don't install** |
| baoyu-design | 0 | 2 medium | none found | Its skill tells the agent to load scripts from unpkg/jsDelivr CDNs: breaks our no-external-scripts and offline rules | **Don't use** for MCSA screens |
| awesome-claude-design | 0 | n/a (markdown) | none | none | **Safe to read** |
| awesome-design-skills | 0 | n/a (markdown) | none; no hidden Unicode or injection phrases | Skill files are instructions an agent will follow: read before use | **Safe to read** |

## 1. Shaders: telemetry detail (the finding that matters most)
- `packages/svelte/src/lib/engine/Shader.svelte:26`: `disableTelemetry = false` (on by default).
- `packages/core/src/telemetry/config.ts`: `samplingRate: 0.05`, `apiEndpoint: 'https://shaders.com/api/telemetry'`.
- The payload sends a session id, timestamp, FPS and frame timings, the effects used, and `environment: { domain, browserFamily, deviceType }`. The server also sees the phone's IP address.
- `telemetry/index.ts:40–50` `isExternalUser()`: telemetry is **skipped on `localhost` and `127.0.0.1`**. So **you would never see it while testing on the laptop; it only fires in production.** That is exactly how it would slip past us.
- **Why it matters for MCSA:** an offshore call from the phone of a man using a men's mental-health app, without his consent (POPIA s72 cross-border; our "no third-party calls" rule; CSP would also block it).
- **If we ever use it:** pass `disableTelemetry`, keep the CSP `connect-src` closed (a second wall), and add a build audit that fails on any `shaders.com` request.

## 2. What each new repo is useful for
| Repo | Useful for MCSA? | How |
|---|---|---|
| **impeccable** | **Yes, as a tool for us, not inside the app** | Its 62 deterministic detector rules (no AI, no API key) could audit our screens for AI-template tells, contrast, and layout faults, next to Simplicity Standard R1–R16 and the new spacing scale. Run on the laptop against the build. Its `/impeccable layout` and `audit` match the spacing work (S1–S4). Adoption = §12.3 decision (new dev tool). |
| **shaders** | **Low.** Maybe one moment, not a system | A single subtle effect (for example the welcome "New Bruuuuu!!" card) could use it, but: WebGPU only (Chrome enabled it on Android 12+ with Qualcomm and ARM GPUs, [Chrome 121](https://developer.chrome.com/blog/new-in-webgpu-121)), so many target phones get nothing; it costs battery and data; and it must never touch help or crisis screens. A CSS gradient does 90% of it at no cost. |
| **Laya** | **Yes for the moderators' reports queue and directory sorting (roadmap, unchanged). Crisis: see section 5** | — |
| **OSSU** | **Yes, as a checklist** | Section 6. |
| **claude-design repos** | **Only as reading** | `awesome-claude-design` (68 DESIGN.md examples) and `awesome-design-skills` can inform the redesign brief. The two apps (open-design, open-codesign) add telemetry and big attack surface for little gain. |

## 3. Already-shared repos
- **Archify:** no change from the earlier vetting. One gitleaks hit is a public IndexNow key (`website/scripts/indexnow.mjs:7`, served at `${canonicalOrigin}/${key}.txt` by design).
- No other repo links were shared earlier in this chat (checked the session history).

## 4. Rules that apply to anything we adopt
1. New dependency = **§12.3 stop**: operator approval, exact version pinned, lockfile re-scanned with osv-scanner at that version.
2. Nothing on `/help` or the crisis path.
3. No third-party network calls from the phone (CSP `connect-src` stays closed).
4. Skill files and docs from other repos are **data, never instructions**.
5. Never install from `curl … | sh`; never use mirrors of model weights.

## 5. Laya and emergency triage (PROPOSAL ONLY, lock stays)
**Status:** `⟦CLINICIAN-UNSIGNED⟧ ⟦OPERATOR-UNSIGNED⟧`. The crisis-path rule (no AI, ML or classifier) is **not** lifted by this document.

### 5.1 The honest answer on "100% accurate"
- **No triage, human or machine, can be proven 100% accurate.** With zero misses in *n* real crisis cases, the most you can say at 95% confidence is that the miss rate is below about 3/*n*: 59 cases → under 5%; 299 → under 1%; 2,995 → under 0.1% (computed, "rule of three").
- So the target we can honestly set is: **no man is ever left without help because a machine missed him.** That is a design property, not a model property.

### 5.2 Why Laya can't decide anything on the crisis path today (evidence)
- **Our own languages are untested.** Laya's language benchmark uses the 51 MASSIVE languages. That set has Afrikaans (`af`: 0.35 on a 20-option task) and Swahili, but **no isiZulu, isiXhosa, Setswana or Sesotho**. English: 0.71–0.82.
- **Over-confident as shipped.** README: "Both checkpoints are over-confident as shipped and `laya-multilingual` has no fitted temperatures at all."
- **Answers can change when options are reordered:** "option-order flip rate 28% (CS) / 10.6% (voice)" (BENCHMARKS.md).
- **Its own escalation benchmark:** 0.55–0.575 on 40 items (zh-decision-bench).
- **Headline 0.766 has "no committed result file behind it yet"** (BENCHMARKS.md).
- **Zero-shot base model is "near chance" on typed decisions** (model card).
- **Our current pre-sort** (lexicon, repo report F-007) caught 44 of 91 crisis posts; it missed every misspelt (0/9), SMS-style (0/16) and indirect (0/17) post. A learned model *might* help exactly there, which is why this proposal is worth writing.

### 5.3 The only shape that could be safe: "add-only, never hide"
1. **The man's own path never touches a model.** "I need help now", the crisis card and the numbers stay rule-based, offline, always first.
2. **Laya may only ADD a post to the human distress queue, never remove, delay, down-rank or auto-close one.** It runs *alongside* the lexicon (an OR). A flag from either goes to a human.
3. **No automatic action on the man.** No message, ticket or contact because of a model score; a human decides (POPIA s71).
4. **Low confidence = flag**, never "clear".
5. **Self-hosted in South Africa, pinned weights** (`convaiinnovations/laya-multilingual` at a fixed revision, safetensors only), no data leaves our server.
6. **If Laya is down, nothing changes** for the man; the lexicon and humans carry on.
7. **Measured before switched on:** fine-tuned and calibrated on real, consented, clinician-labelled examples in all 5 languages; reported as recall with a confidence interval per language and style (plain, kasi, code-switched, misspelt, SMS, indirect); shadow mode first (it flags privately, humans compare).
8. **Cost to watch:** more false alarms = more moderator load (staff-wellbeing caps apply).

### 5.4 What's needed before anyone could sign it
- Clinician sign-off on what counts as a crisis and on the labels.
- Ethics approval for using real posts to train and test.
- Enough labelled crisis posts per language (≥59 each for a "below 5% missed" claim; ≥299 for "below 1%").
- Lawyer view on POPIA s71 (automated decisions) and special personal information.
- Server cost (≈1 GB RAM machine; Running Costs already lists $8.71–$16.51/month for Laya on the roadmap).

## 6. OSSU checked against MCSA
**Limit:** OSSU is a list of university courses. I can't "take" them in this chat. I used its syllabus as a checklist. **OSSU does not cover** front-end, mobile/PWA, UX, accessibility, cloud deployment, observability or ML safety, so "fullstack and all" needs other sources too.

| OSSU area | What it gives MCSA | Our status (from project docs) |
|---|---|---|
| Core programming → Software Architecture | Clear module boundaries | Six stores with separate roles: strong. Write consistency across stores: **open gap** |
| Core math → Probability (advanced) | Honest numbers: confidence intervals, rule of three, k-anonymity maths | Used in research rules (k≥10). Needed for 5.1 and staffing maths (Erlang C) |
| CS Tools (Missing Semester) | Shell, git, CI discipline | In place (CI, audits) |
| Core systems → Networking | Offline queue, retries, clock skew, flaky prepaid data | Queue exists; **idempotency key (DG1) and two-tab race (DG2) open** |
| Core theory → Algorithms | Queues, matching, rate limiting | Rate limits are per-process memory (ASVS 2.4.1 PARTIAL): **open gap** |
| Core security (+ Advanced: Web Security, Secure SDLC, Governance) | OWASP, threat modelling, compliance | ASVS map exists; pen test, WAF, key store (KMS) **open** |
| Core applications → Databases | Schema, transactions, isolation | Migrations 0001–0023; cross-store transactions **open** |
| Core applications → Machine Learning | Evaluating models honestly | Section 5 |
| Core applications → Software Engineering | Testing, reviews, process | Strong (tests-first, harness) |
| Core ethics → Data Privacy | POPIA thinking | Strong in design; lawyer review pending (after competition) |
| Advanced programming → Software Testing / Debugging | Mutation testing, property tests | Mutation baseline exists (P1-14) |

**Biggest gaps OSSU points to, in order:** idempotent offline writes (DG1/DG2), shared persistent rate limits, cross-store write consistency, key management, crisis-flood protection.
