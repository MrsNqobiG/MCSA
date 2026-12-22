# MCSA build toolkit: the best combination for Claude Code (v1, 29 Oct 2026)

**Operator (29 Oct):** "out of all these resources, the best combination of tools that will ensure claude code builds an undefeated app." Use free tools; replace anything paid with a free, legal alternative.

## Limits, read first
- **No toolset makes an app "undefeated".** The backend spec (29 Sept) already says nothing is uncrackable. What this toolkit does is **catch failures before men meet them**, and make the help path keep working when things break.
- **Picked from 131 repos checked on 29 Oct**: 82 fully scanned, 49 large or native ones checked for licence and README only (four batches; details in `MCSA_Repo_Scan_Batch2_v1.md`) plus the 10 from 27 Oct. Tools outside those lists are marked *not scanned*: candidates, not findings.
- **MCSA is a SvelteKit web app (PWA)** on Node 22 and Postgres. Native Android, iOS, Flutter and React Native tools don't apply, so most of the mobile lists you shared are "study only".
- **Every new dependency still needs §12.3 approval**, and none of these goes near the crisis path's no-AI lock.
- **"Free" means no licence fee.** Servers, bandwidth and people's time still cost something; where they do, it's said.
- **Confidence:** high on licences and what each tool does (read from each repo); medium on the choices (judgement).

## The combination, stage by stage
| Stage | Tool (licence) | Its job in MCSA | Why this one |
|---|---|---|---|
| **Method** | **The operator's harness (R1–R6)**, plus **superpowers**' test-first skill (MIT) | Every crisis-path fix test-first and alone (decided 29 Oct) | The harness stays in charge. One method source avoids clashing instructions; agent-skills (MIT) overlaps it, so it's a reference only |
| **Design** | **impeccable** (Apache-2.0; on the laptop, not in the app) and **ui-skills** (ibelick, MIT) | Screen quality against the spacing system and the Simplicity Standard | Scanned clean. open-design and open-codesign were rejected for their telemetry (27 Oct) |
| **Writing code: how much** (added 30 Oct, operator) | **ponytail** (DietrichGebert, MIT; skill files only, hooks off; installing is a §12 approval) | The smallest change that fully solves the task: reuse what the repo has, no new dependency for a few lines, grep every caller before changing a function. `/ponytail-review` and `/ponytail-audit` read the connected code, not only the diff | Its rule is «never cut validation, error handling, security, or accessibility», which fits ours. Its test floor (one small test for non-trivial logic) is **below** ours: crisis-path work stays test-first under CLAUDE.md §7, and CLAUDE.md wins over plugin rules |
| **Code guardrails** | TypeScript, **svelte-check**, **ESLint**, **Prettier** (approved 29 Sept); **Semgrep Community Edition** (LGPL-2.1); **gitleaks** (MIT); **osv-scanner** (Apache-2.0) | Type errors, bug patterns, leaked secrets and known-vulnerable packages, on every pull request | All free. Semgrep's own README says the free edition "will miss many true positives" across files, so it's one layer, not the whole wall |
| **Security review** | **Trail of Bits skills** (CC-BY-SA-4.0) with **OWASP ASVS** (CC-BY-SA-4.0) as the checklist | Claude reviews our code against a recognised web-app standard | ASVS is the web standard (the backend spec already maps to it). **MASVS/MASTG** (mobile) are reference only for phone storage and privacy |
| **Journey and accessibility tests** | **Playwright CLI and MCP** (Apache-2.0) | Click through every top task for every role, keyboard-only and with screen-reader checks; plus a random "monkey" run that taps anything | The browser equivalent of Appium, Detox, Espresso and Maestro. One E2E tool, not four |
| **Breaking things on purpose (anti-fragility)** | **chaos-maker** (MIT; has a Playwright package) in the browser; **Toxiproxy** (MIT) between server and database | Prove the help path still works offline, on a dropping connection, and when Postgres stalls | These test our offline-first promise directly. The native chaos tools (Monarch, apk-medit) don't fit a PWA |
| **Run-once background jobs** (C8 crisis fix) | **Postgres advisory locks** (built in; docs §13.3) | Each job (crisis sweeper, purge, monitor) runs once even with several servers | No new service, no cost. trigger.dev would add Redis and workers |
| **Monitoring** | **OpenTelemetry** (approved 29 Sept), self-hosted | Errors and slow paths, with no men's data leaving us | Third-party crash tools (Sentry, measure-sh) send data out; measure-sh is mobile-only anyway |
| **Post-quantum** | No library. **Node 22.20+** and a TLS host offering X25519MLKEM768 | Protect traffic against "record now, decrypt later" | Browsers already do it by default (Chrome/Edge 131+, Firefox 132+, Safari 26+) |
| **Context for Claude** | **repomix** (MIT), **with `.env` and secrets excluded** | Pack the codebase for whole-system reviews | Our rule: never read `.env` |
| **Spoken help in our languages** | **Native-speaker recordings** for fixed messages | Help card, tour and key lines read aloud in all 5 languages | Free (people's time), best quality, and it meets the "named human source" rule. See voices below |
| **Gatherings online** | **owncast** (MIT; directory listing off by default), audio-first; small huddles: the browser's own peer-to-peer audio (some connections need a relay server, which costs money) | Conferences and link-ups for men who can't travel: brotherhood's side door | Software is free; a server and bandwidth are not (§12). Audio keeps men's data costs low (B7) |

## Paid things, and the free legal route
| Paid | Free route |
|---|---|
| Semgrep Pro rules and engine | Semgrep Community Edition, plus Trail of Bits review, plus tests. *We accept that it misses cross-file bugs.* |
| Snyk (needs an account; tiers) | osv-scanner (free) for vulnerable packages |
| AI pentest agents (Strix, PentestGPT: paid LLM keys) | OWASP ASVS review and our own Playwright and chaos tests now; **the independent pen test stays** (operator budget item). OWASP ZAP is a free scanner candidate (*not scanned*) |
| trigger.dev cloud | Postgres advisory locks |
| rxdb premium storage | Our own offline store, or rxdb's free Dexie storage |
| Commercial TTS voices; Meta MMS voices (**non-commercial**, cc-by-nc-4.0); Lwazi III isiZulu (**non-commercial**, CC BY-NC-SA 4.0) | **Native-speaker recordings.** If text-to-speech is ever needed: Google and North-West University's voice data for **Afrikaans, Sesotho, Setswana and isiXhosa** is **CC BY-SA 4.0** (commercial use allowed with credit and share-alike; training a voice still needs compute). **No free commercial isiZulu data was found.** |
| Crash reporting (Sentry, Firebase) | OpenTelemetry, self-hosted |
| Hosted webinar platforms | owncast or mediamtx (MIT), audio-first |
| Tenable, Palantir SDK, cloud-AI vision APIs | Not needed for MCSA |

**"Reverse engineer and improve" (operator), applied legally:**
- We study public documentation and open code, then build our own version.
- We don't decompile paid tools, copy non-public code (e.g. rxdb's premium plugins), or bypass licence checks or paywalls.
- Licence duties we accept: **CC-BY-SA** (credit and share-alike) for ASVS, Trail of Bits and the voice data; **AGPL** only if we run a modified AGPL server (none chosen).
- ⟦LAWYER⟧ for edge cases, including whether MCSA counts as "commercial" for non-commercial licences (assume it does).

## Why not the rest (one line each)
- **Native frameworks** (Flutter, React Native, Expo, RIBs, Composable Architecture, the Android samples): a rewrite away from the PWA.
- **Native testing, debugging and size tools** (Appium, Detox, Espresso, Maestro, fastlane, Flipper, LeakCanary, app-sizer, MTHawkeye, Monarch, apk-medit and others): don't apply to a web app. **Their ideas do**, and are covered above:
  - test every action;
  - break the network on purpose;
  - set a size budget, enforced in CI (the offline help card is recorded as under 6 KB; a CI size check is worth adding).
- **Accessibility apps for blind, Deaf and hands-free users:** study only. On-device processing, screen-reader-first design and captions carry over. **The sign-language ones are ASL, not SASL.**
- **Rejected outright:**
  - **Security risk:** chisel (a firewall tunnel), spy-debugger (13 critical vulnerability groups).
  - **Wrong purpose:** the defence and surveillance repos; blockchain (a permanent ledger vs a man's right to deletion).
  - **Licence problems:** repos with no licence, and AGPL video tools with paid APIs.
  - **No job for us:** agent "operating systems" and book-summary skills (wondelai), which would only add context noise.

## How Claude Code uses it (order)
1. **Guardrails into CI first:** types, lint, Semgrep, gitleaks, osv-scanner.
2. **The 6 crisis-path fixes**, each test-first and alone: Playwright journey, then chaos-maker and Toxiproxy failure tests, then the fix. The background-jobs fix uses advisory locks.
3. **An ASVS review with Trail of Bits skills** on the result, plus `/ponytail-review` on each change and one `/ponytail-audit` of the whole repo; findings tracked like every other defect.
4. **Accessibility and journey tests** across all roles and top tasks, run on every pull request.
5. **Then the brotherhood backend** (C7), under the same gates.
6. **Before launch:** the independent pen test, the TLS and post-quantum check, and the native-speaker recordings.

## Sources
- Each tool's own repo (README, LICENSE) at the commits in `scratchpad/r2/res/`.
- [Cloudflare: PQC support (updated 24 Jun 2026)](https://developers.cloudflare.com/ssl/post-quantum-cryptography/pqc-support/)
- [PostgreSQL 16 docs §13.3, Explicit Locking (advisory locks)](https://www.postgresql.org/docs/16/explicit-locking.html)
- [SADiLaR: High quality TTS data for four South African languages (CC BY-SA 4.0)](https://repo.sadilar.org/handle/20.500.12185/527?show=full) · [OpenSLR 32](https://openslr.org/32)
- [SADiLaR: Lwazi III isiZulu TTS Corpus (CC BY-NC-SA 4.0)](https://repo.sadilar.org/handle/20.500.12185/269?show=full)
- [Hugging Face: facebook/mms-tts (cc-by-nc-4.0)](https://huggingface.co/facebook/mms-tts/tree/main)

---

## Addendum (29 Oct): Hugging Face search, and triage and screening repos
### Hugging Face: free voices for our languages
- **How it was searched:** Hugging Face's model search, filtered to text-to-speech and text-to-audio for isiZulu, isiXhosa, Setswana, Afrikaans and Sesotho (2- and 3-letter codes), plus a name search. **241 distinct models.** Licence tags were read, then the source model card for each realistic candidate.
- **Not covered:** the rest of the site's millions of models (speech recognition, chat models and so on), since they're not needed. *My first query silently ignored the language filter; I caught it and redid it.*
- **Licence tags on Hugging Face can be wrong.** OmniVoice's own card says the pre-trained model is "licensed under the CC-BY-NC due to constraints from its training data", yet about 60 copies of it are tagged Apache-2.0. **Always read the original model's card.**

| Model | Our languages | Licence (from the source card) | Verdict |
|---|---|---|---|
| UBC-NLP Simba-TTS | Afrikaans, Sesotho, isiXhosa, Setswana | CC BY 4.0 (its training set is gated, so not checked) | **Best free candidate** for these four, after a data-licence check and native-speaker review |
| Sunbird Orpheus-3B multilingual | af, st, tn, xh | Apache-2.0; built on Orpheus (Llama-based); training set gated, not checked | Second candidate; heavier (3B) |
| k2-fsa OmniVoice (and its copies) | 600+ incl. isiZulu | **Non-commercial** (CC-BY-NC) | No |
| Boson Higgs TTS 3 | incl. isiZulu | **Research and non-commercial only** | No |
| Meta MMS, SeamlessM4T v2 | incl. isiZulu | **cc-by-nc-4.0** | No |
| NOESIS, dia-1.6b-african | tagged isiZulu | Apache tags, **training data not stated** | No (provenance unknown) |

**Result:** there's still **no free isiZulu voice we can use commercially with a clear source.** Fixed messages are recorded by native speakers (as decided); Simba-TTS covers the other four languages if text-to-speech is ever needed.

### Triage and screening repos (11 checked)
| Repo | What it is | Licence | Verdict for MCSA |
|---|---|---|---|
| CubeStar1/triage-flow | AI symptom triage (Gemini, image model) | **None** | **No.** AI triage breaks the crisis-path lock |
| Rescueaii/rakshai | AI disaster triage | **None** | **No.** It also **commits a `.env` file with a token** |
| xiapuyang/ClarityMed | Local-first medical AI with a **fixed-rule emergency gate before any AI** | MIT (toolchain: 20 critical vulnerability groups) | **Study the pattern only.** MCSA's help path is already fixed rules and human-gated |
| emanuele-tarchi-it/medical-triage-system | Rule-based triage as a governance and compliance case study | GPL-3.0 | **Read** for ideas on documenting clinical-decision software |
| innershell/wp-triage-algorithm-plugin | WordPress questionnaire plugin (2019) | **None** | No |
| ReproNim/reproschema + reproschema-library | A standard format for questionnaires; the library has 90 assessments incl. **PHQ-8, PHQ-9, GAD-7** | Apache-2.0 (each questionnaire has its own terms) | **Consider for the research programme only** (R9: ethics-approved, consented, never shown to him or acted on automatically; PHQ-9 only with a clinician-run crisis route). Instrument terms to be checked ⟦LAWYER⟧ |
| SteveKGYang/MentalLLaMA | A language model that analyses social-media posts for mental health | MIT (code) | **No.** AI reading men's words for mental health is profiling and breaks the lock |
| CAS-SIAT-XinHai/CPsyCoun | Chinese counselling-dialogue model framework | CC BY 4.0 | No |
| erosson/freecbt; Flaque/quirk | CBT thought-record apps (quirk is unmaintained) | GPL-3.0 | **Study for the Tools and journal design only.** GPL code isn't copied |

*The pasted list gave no owners for MentaLLaMA, CPsyCoun, freecbt and quirk; these are the best-known repos with those names.*

**Sources (addendum):** Hugging Face model cards for k2-fsa/OmniVoice, UBC-NLP/Simba-TTS-xho, Sunbird/orpheus-3b-tts-multilingual, unsloth/orpheus-3b-0.1-pretrained and bosonai/higgs-tts-3-4b; each repo's own README and LICENSE.

### aipoch/medical-research-skills (checked 29 Oct, commit 686e09d, MIT)
- **What it is:** 602 agent skills for medical research (literature, study design, data analysis, academic writing), plus a skill auditor. It's 805 MB, mostly bioinformatics reference data MCSA doesn't need.
- **Safety:** nothing malicious found.
  - The 8 secrets hits are documentation examples (Benchling API docs).
  - The 21 hidden-character files are machine-translation leftovers (zero-width spaces in comments and strings).
  - No install hooks and no prompt-injection phrases.
  - The 159 "analytics tracker" hits are false positives ("amplitude" in signal-processing skills).
  - A few skills call paid AI APIs (slides, podcast summary, paper-to-web, image generation); not needed.
- **Use for the research programme only (dev-time, never in the app or near the crisis path):**
  - **systematic-review-screener** (PRISMA) and **reporting-guideline-compliance-checker** (CONSORT, STROBE, PRISMA): evidence work like the barriers audit, and the pilot write-up;
  - **sample-size-and-power-planning-assistant**, **feasibility-aware-study-planner** and **confounder-and-bias-control-planner**: designing the founding-cohort pilot;
  - **irb-application-assistant** and **patient-consent-simplifier**: drafting aids only. They're written for US IRB and FDA rules, so CPUT's ethics committee requirements, NHREC guidance and POPIA govern. Every consent word stays human-reviewed (lawyer, clinician).
- **Don't use:**
  - **medical-translation**: it breaks our "named human source, never machine translation" rule.
  - **study-design-scale-selector**: it picks risk-of-bias tools for appraising papers, not questionnaires, so it doesn't help the stigma-scale question.
- **Load selectively:** copy only the chosen skill folders, read each SKILL.md first, and leave out the 800 MB of data. Its own skill-auditor can be run on them first.

## Addendum (29 Oct): sociology and social-science research repos

**Question asked:** can these help the brotherhood bond "in a scientifically sound, structured manner" for all four user groups (men, grootmen, pros, moderators)?
**Short answer:** none of the four contains a validated way to measure belonging or community. They are research-workflow helpers for AI agents. The belonging science MCSA uses is already in the project (Coping Toolkit L1–L3: Groups 4 Health, the social identity approach, UCLA loneliness measures). Brain-chemistry framing stays out (25 Oct decision).
**Method:** existence by `git ls-remote`, shallow clone, gitleaks, osv-scanner, pattern grep, hidden-character check. Nothing installed or run. The two GitHub topic pages (sociology, social-science) are lists of other repos, not repos, so they weren't scanned.

| Repo (commit) | What it is | Licence | Safety | Cost | Verdict |
|---|---|---|---|---|---|
| ptreezh/sscisubagent-skills (38d78e5) | 65 Chinese-language social-science "expert" skill folders (README says 66; an index file says 60) | **No repo licence file.** 61 of 65 skills say MIT in their own header; its skill-creator folder carries an Apache-2.0 licence file | 0 secrets. 2 medium vulnerability groups (numpy 1.21.0). `eval()` on model formulas in system-dynamics tools. **18 skill folders carry a rule "after creating a task list, immediately run the first task, do not ask the user"**. A `chat.message` hook injects context into every message | Free | **Not needed now; single folders only if ever used.** *(Revised 29 Oct: the operator is fine with agents starting on their own, so the no-asking rule is no longer a reason against it.)* Remaining reasons: no repo-wide licence; the `chat.message` hook adds its own context to every message (skip the hook); `digital-durkheim-expert` has an **LLM "suicide type" analyser** that must never touch MCSA data (crisis-path lock); its "social integration" tool is an LLM judgement, not a validated measure. `thematic-analysis-expert` offers a codebook mode, which fits our research rule (AI suggests codes from the researcher's codebook only), and an inductive "code emergence" mode, which doesn't. `grounded-theory-expert` itself bars fully automatic code naming |
| wentorai/research-plugins (bf44b3c) | 433 English research skills + agent tools for 18 free scholarly databases (README says 34 tools) | MIT | 19 secrets hits are all `YOUR_TOKEN` placeholders. 0 vulnerabilities. No install hooks. Tool requests carry wentor.ai's contact e-mail | Free databases; a few skills point to paid AI APIs (OpenAI, Anthropic, Azure) | **Optional, research only.** `survey-research-guide` (reliability, validity reporting) and `network-analysis-guide` are general textbook guides. Load only those folders; set our own contact e-mail |
| luwill/research-skills (2b6f5bc) | 6 academic skills: literature search with measured recall, reviews, papers, proposals, slides | MIT (README; LICENSE files in 2 folders) | 2 secrets hits are file names in test data. 3 hidden-character files are deliberate test cases. Lockfiles (scanned one by one after the whole-repo scan returned nothing): 1 critical, 15 high, 13 medium, 2 low groups, mostly in lit-search's `uv.lock` | lit-search screening needs an LLM key (any OpenAI-compatible endpoint, **including a local Ollama**, which is free); an optional third-party TypeSafe judgement API (cost not checked); paper-slide-deck needs a Gemini key | **Optional, research only.** `lit-search` (strong anti-fabrication rules, recall evidence) could help the evidence reviews. Public literature only; never participant data |
| expectedparrot/edsl (dd4d737) | Python tool for running surveys on **AI "respondents"** (simulated people) | MIT | 2,302 secrets hits are cache-key hashes in tests (false positives). **osv: 12 critical, 108 high groups** in its lockfile. Its run settings don't disable remote inference or the remote cache by default (`disable_remote_inference: bool = False`) | Model API keys or Expected Parrot credits (free credits on sign-up) | **No.** Answers from AI personas are not evidence about South African men; using them in place of real men's voices would be a validity failure. At most, a pre-pilot check that a questionnaire's wording parses, and even that needs care |

**What would actually serve the four groups (from evidence already in the project, not from these repos):**
- **Men:** crew programme in the Groups 4 Health style (Coping Toolkit L2), with loneliness measured by a validated scale. The trials we opened used RULS-8 and the 3-item UCLA. Neither has been validated in our docs for South African men or in isiZulu/isiXhosa; choosing the measure is an open research decision (R7, R9 pattern: consented, ethics-approved).
- **Grootmen, pros, moderators:** R8 already names "a validated staff measure (to choose)". Belonging for staff sits there, with separate staff consent.
- **Never:** variable rewards, streak pressure or "loops" designed to pull people back; the 25 Oct decision bans brain-chemistry claims.

**Confidence:** high on licences, costs and the auto-run rule (read at source, counts recomputed). High that EDSL's synthetic respondents can't stand in for real men (that is what the tool does by design). Medium on "none contains a validated belonging measure": I searched names and keywords and read the relevant skills, but did not read all 500+ skill files.

## Addendum (30 Oct): ponytail (DietrichGebert/ponytail)

**Operator:** "use this repo too" (30 Oct).
**Checked:** commit 96608e0 (29 Oct), MIT. Static scan only; nothing installed or run.

**What it is:** skills and hooks that make the coding agent write the smallest complete change. There are six skills: ponytail, review, audit, debt, gain and help. In Claude Code it can also show a "band" above the prompt with each task's cost, tokens, agent time, reuse and test status, plus a local board page.

**Safety:**
- **Clean scan.** 0 secrets hits. No lockfiles and no package dependencies. No install scripts. No hidden characters.
- **Hooks run on every session start, subagent start and prompt.** They are local Node scripts that list your tracked files (`git ls-files`) and track the mode.
- **The band can import your past Claude Code sessions** into a local ledger in `~/.config/ponytail/band/`. Those transcripts contain MCSA work, so keep the band off or local.
- **One outbound call, off by default:** a webhook you would have to configure yourself.
- **Benchmark tools** (not part of the skill) call paid AI APIs with your own key.

**Cost:** free. Only the optional benchmarks cost money.

**Claims:** the README reports, for example, 53% less code and 98% of risky logic shipping with a test (68% without). These are the author's own benchmarks (39 tasks, 5 runs each). **Not independently checked.**

**How MCSA uses it:**
- **Copy the skill files only.** Leave the hooks and band off; CLAUDE.md §4 asks for a minimal or off hook profile.
- **CLAUDE.md and the harness win where they differ:**
  - crisis-path work stays test-first;
  - dependencies still need §12 approval;
  - limits still come first in every report. Ponytail puts "what I skipped" at the end; our rule puts it at the start.
- **Good fit:** its "grep every caller, fix the root cause once", "never add a dependency for a few lines" and "keep the structure the codebase already has". These match the build rules and the Simplicity Standard.

**Confidence:**
- **High** on licence, safety and what the hooks do, because the code was read at source.
- **Low** on the benchmark numbers, because they're the author's own and I didn't re-run them.

## Addendum (31 Oct): batch 3 (12 links)
**Method:** static scan (nothing installed or run); sites read with the fetch tool. Rows are in the Resource Catalogue (10 new; superpowers and Strix were already there). Not yet re-checked by a second agent.

| Resource | What it is | Verdict for MCSA |
|---|---|---|
| google/elephant-goldfish-model (Apache-2.0) | Spec drafting with a deep-context writer and zero-context reviewers; no hooks, no telemetry (its privacy doc) | **Consider (§12.3):** the best fit for design work that hit our ceiling, e.g. the AI second opinion. Same idea as harness v2's fresh-agent checks |
| cloudflare/security-audit-skill (MIT) | Multi-agent security audit: coverage ledger, fresh verifiers that try to disprove each finding, zero-dependency validators | **Consider (§12.3):** complements Trail of Bits and ASVS; own code only; not a pen test |
| obra/superpowers (MIT) | Already adopted (test-first skill) | Unchanged; set its telemetry opt-out |
| usestrix/strix | Already assessed | Unchanged: not now (paid LLM key; staging only with written scope) |
| anomalyco/opencode (opencode.ai, MIT) | Another AI coding agent | **Study only.** We build with Claude Code; its free models store data |
| tiptreesystems/lacuna-research-mcp (MIT) | Map of machine-learning research via a hosted API | **Don't use:** no MCSA job |
| storytold/artcraft (getartcraft.com, MIT/Apache) | Desktop AI image and video studio; cloud models; PostHog analytics | **Don't use** in the app (no photos); marketing at most, analytics off |
| Autom8AI/Open-Higgsfield-AI | AI image/video studio via Muapi.ai | **Don't use:** no licence file, unclear provenance, paid API |
| myshell-ai/openvoice (MIT) | Voice cloning; none of our languages | **Don't use:** native-speaker recordings stand; no cloning without written consent |
| OpenWhispr/openwhispr (MIT) | Desktop dictation, offline Whisper possible; telemetry off by default | **Study only:** fine for the operator's own offline dictation; never men's or session audio |
| calcom/cal.com (cal.com) | Repo is now "Cal.diy" (MIT, "personal, non-production use"); hosted Cal.com is paid | **Don't use:** our own bookings exist; booking data stays in our SA store; telemetry on unless disabled |
| eyaltoledano/claude-task-master (MIT + Commons Clause) | Task tracking for AI agents; anonymous telemetry ON by default; needs AI keys | **Don't use:** overlaps our plan, ledger and superpowers |

**Added 31 Oct (later):**

| Resource | What it is | Verdict for MCSA |
|---|---|---|
| fredericvilcot/clean-claude (BSD 3-Clause, commit bfab891) | "Software Craft" agent team for React + TypeScript + TanStack Query; four hooks, one blocks all agents on any other stack | **Don't use:** MCSA is SvelteKit, so its guard hook would block our agents; curl \| bash install |
| logic-extract (mcpmarket.com listing; source given as jschulte/claude-plugins) | Listing says: traces logic across repos into BMAD-format specs | **Don't use:** the skill is not in its source repo any more (4 plugins at commit 906a8be, 10 Oct 2026; the March commit a third-party audit names is gone from GitHub), so a download cannot be checked against source; MCSA is one repo |

**Operator approvals, 31 Oct (canonical "Approvals round 2"):** gitleaks; Semgrep CE (local rules, `--metrics=off`); repomix (`.env` excluded); `@types/pg`; remove the Stryker Vitest runner; skill copies of superpowers TDD, ponytail (hooks and band off), elephant-goldfish-model, cloudflare security-audit-skill, and Trail of Bits differential-review, sharp-edges and agentic-actions-auditor.
