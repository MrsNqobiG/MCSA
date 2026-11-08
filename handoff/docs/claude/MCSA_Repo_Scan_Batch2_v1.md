# MCSA repo scan, batch 2: safety, costs and fit (29 Oct 2026)

**Operator request (29 Oct):** scan the shared repos for safety and security; find any API or dependency that would cost money; audit how they could make MCSA the best app for its purpose, including the new top goal **G0: "No barrier stands between a man and help"** (brotherhood as the side door). Barriers are numbered as in `MCSA_Barriers_Audit_v1.md`.

## Limits, read first
- **Static scan only.** Each repo was cloned (latest commit, shallow). **Nothing was installed, built or run.** Code can behave differently when it runs.
- **The GitHub API is blocked in this session**, so star counts and issue history are missing. Code, licence and last commit came from git itself.
- **Tools:** gitleaks 8.28.0 (secrets) and osv-scanner 2.2.2 (known vulnerabilities in lockfiles), both checked against their published checksums; plus my own pattern scan (install hooks, remote scripts, telemetry, paid-API keys, hidden characters, injection phrases).
- **Vulnerability counts cover each repo's whole toolchain**, not just what would ship. Only a package we actually add matters, and it gets re-scanned at the version we pin.
- **The paid-API sweep is a keyword search, and it's noisy** (e.g. "Tenable" also matches `getEnabled`). Every cost claim below was confirmed by reading the repo's own README or config. Anything not confirmed says so.
- **The pasted lists were AI-written and partly wrong.** Two repos don't exist (`google/e2e-test-runner`, `RazrFalcon/pingo`). One had the wrong owner: plugNmeet is `mynaparrot/plugNmeet-server`. One name ends in a full stop (`pandykad/A-EYE-…-People.`).
- **Not assessed:** glaido.com (the site couldn't be opened here, and search found only unrelated apps); huggingface.co/models (a hub of thousands of models, each with its own licence); "Claude-Red", which had no link and is offensive tooling.
- **MCSA's stack** (from the 29 Sept backend spec): a SvelteKit web app (PWA), Node 22, Postgres, Fly.io config. **Native Android, iOS, Flutter and React Native code can't be dropped into it.** It can only be studied.
- **Confidence:** high on what the code and licences say (each is quoted from the repo); medium on fit (judgement).

## Coverage
- **102 repos.** 73 got the full scan; 29 very large, established projects got only a licence and README check (blockchain, Expo, Supabase, and native mobile tooling).
- **The full results table** (commit, licence, secrets, vulnerability groups, hidden characters for each repo) is in the workspace at `scratchpad/r2/summary.tsv` and `res/`. Highlights are below.

## Safety findings that matter
1. **Committed keys:**
   - **Sign-Language-Recognition** (Volcandrabuzz) has what look like real Google API keys inside a built JavaScript bundle.
   - **HandyVoice** commits a Firebase config with an API key.
   - Never copy either; their keys are exposed. I haven't reproduced the values.
2. **mirotalkbro ships a private TLS key** (`app/ssl/key.pem`). Deployed as-is, anyone could impersonate the server. Replace it before any use.
3. **No licence file** means all rights reserved: readable, not reusable. That applies to:
   - A-EYE, blind-assist-app, Poleproject, HearMeWhenYouCanNotSeeMe, Sign-Language-Recognition, HandyVoice, sannabotapp, VisionAid, remote-logcat;
   - **course-video-manager** (no licence file or licence field);
   - PQClean (its licences are per folder).
4. **Licences that bind us if we ship them:**
   - **AGPL** (mirotalkbro, VoiceStudio, OpenMontage, OpenViking, Orodruin): running a modified copy as a service means publishing our changes.
   - **Reticulum's licence** forbids any use "in the creation of an artificial intelligence, machine learning or language model training dataset".
5. **Hidden characters:** found in 12 repos; every one I inspected was benign (emoji joiners, byte-order marks, translation marks, or tools that detect them). *My first check was broken by a locale error. I caught it, redid it in Python, and the results above are from the redo.*
6. **Most other secrets hits are test fixtures or samples:**
   - post-quantum-mcp: 223 of its 227 hits are AES test vectors;
   - plugNmeet: sample configs;
   - repomix: its own secret-detection tests.
7. **Maintenance:**
   - **PQClean** is retired and read-only; its README points to pq-code-package instead.
   - **solana-labs/solana** is a public archive.
   - spy-debugger (last commit 2021) carries 13 critical vulnerability groups.
   - battery-historian's last commit was 2017.

## What costs money (confirmed from each repo's own files)
| Repo | Free part | What costs money |
|---|---|---|
| rxdb | Core (Apache-2.0) with the Dexie storage | Its docs push the **premium IndexedDB storage** "in production"; premium plugins are bought |
| trigger.dev | Self-hosting (Apache-2.0; Docker install docs in the repo) | The managed cloud. Self-hosting still needs servers plus Postgres and Redis |
| plugNmeet | Server (MIT) | Hosting LiveKit, Redis and NATS; its AI features need Azure or Google accounts |
| owncast, mediamtx | The software (MIT) | Servers and bandwidth for every viewer |
| OpenMontage | Some free workflows | Built around paid providers (fal.ai, ElevenLabs and others); "more keys = more tools" |
| Strix, PentestGPT | The code | **An LLM API key** (OpenAI, Anthropic, Google…) for every run |
| pqc-tools | The scanner | Its optional AI "triage" needs an Anthropic or OpenAI key |
| pqc-posture | — | Built for **Tenable Vulnerability Management**, a paid product |
| palantir/defense-sdk-examples | Example code (Apache-2.0) | Needs access to Palantir's commercial Defense SDK |
| VoiceStudio | The app (AGPL), local models | Some voice-model weights are **non-commercial only** (its own licence list); it can also call paid voice services |
| Blind/Deaf apps using Gemini, OpenAI or Microsoft APIs (Blind-Nav, VisionAid, VizAid, sannabot) | — | Per-call cloud AI, and images or voice sent offshore (POPIA s72) |
| Playwright CLI/MCP, Trail of Bits skills, superpowers, agent-skills, repomix, UI and design skills, liboqs, mlkem-native | **Free** | Nothing found |

## Post-quantum encryption: what MCSA actually needs
- **The threat:** a future quantum computer could break today's *public-key* exchange, and recorded traffic could be decrypted later. Stored data under AES-256-GCM (symmetric) isn't the target of that attack.
- **It's already on by default in the browsers our men use** (Cloudflare's docs, updated 24 Jun 2026):
  - Chrome and Edge 131+;
  - Firefox 132+ on desktop, 145+ on Android;
  - Safari 26+.
  - **Chrome on Android isn't listed there**, so I can't confirm it.
- **Node.js has it by default from 22.20.0** (OpenSSL 3.5).
- **So MCSA needs no post-quantum library.** It needs the existing operator task done: confirm the server runs **Node 22.20 or later** and that **whatever terminates TLS** (Fly.io's proxy or a CDN) offers X25519MLKEM768. That check isn't done yet.
- **One independent measurement:** 49.3% of key exchanges across 32,011 domains already used it (Dubey & Varshney, arXiv 2606.16473, June 2026). The paper notes this depends on its own scanning client.
- **The repos:** don't use PQClean (retired). liboqs and mlkem-native are the maintained references if app-level post-quantum crypto is ever needed. pqc-tools' scanner could be run once on our code (no key needed). post-quantum-mcp and pqc-posture aren't needed.

## Fit for MCSA, and the barriers they touch
### Use now (free, dev-time only, nothing ships to men)
- **Playwright CLI and MCP** (Apache-2.0): browser tests that click through every journey, including keyboard-only and screen-reader checks. **This is the PWA answer to the native testing tools** (Appium, Detox, Espresso, Android Monkey). A random "monkey" test can run the same way in the browser. *Barriers: B15 disability, and fewer bugs on the help path.*
- **Trail of Bits skills** (CC-BY-SA-4.0): security-review playbooks for our own code. *Barrier: B5 trust.* Read each skill before loading it; skill files are instructions to an agent.
- **superpowers / agent-skills** (MIT): test-first engineering methods. They fit the crisis rule "each fix test-first and alone".
- **repomix** (MIT): packs a codebase for review. **Only with `.env` and secrets excluded** (our rule: never read `.env`); never on real data.

### Consider, each needing an operator decision (§12: new dependency or paid service)
- **Live gatherings online** (conferences, link-ups, webinars: the brotherhood side door):
  - **owncast** (one-to-many video plus live chat; listing off by default) or **mediamtx** (media server).
  - **Watch:** video costs men data (B7), so plan audio-first and low-bitrate, with recordings.
  - **Skip plugNmeet and mirotalkbro for now:** heavier stacks, and mirotalkbro carries AGPL plus the shipped key.
- **Run-once background jobs** (the C8 crisis-path item, M-11): trigger.dev can do it self-hosted, but adds a Redis and worker stack. A Postgres-based job queue inside our existing database may be lighter. *That option isn't scanned yet; it's a suggestion, not a finding.*
- **Read-aloud in our languages (B10, B15):** VoiceStudio, as an **offline studio tool** to pre-record fixed messages. Its lists include isiZulu and isiXhosa (dubbing) and Afrikaans and Setswana. Conditions:
  - commercially licensed voices only;
  - **native-speaker review** of every clip (our "named human source" rule);
  - never clone a real person's voice without written consent.
  - Quality in our languages is **untested**.
- **rxdb:** only if our own offline sync proves too weak, and note the paid storage.

### Study only (native apps; ideas, not code)
**Blind, Deaf and hands-free apps** (Blind-Nav, BlindApp, A-EYE, Aamba, blind-assist, helprr, VizAid, sonavi, Poleproject, BeAware, HandyVoice, ADAB, MotionScroll, OpenMouse, Dicio, IKSHA, ScreenSaathi, VisionAid). The lessons for MCSA:
- **On-device and offline first** (blind-assist, Dicio, IKSHA). It matches our design, and avoids sending a man's camera or voice offshore.
- **Screen reader and switch access are first-class.** Head-tracking and dwell-click (MotionScroll, OpenMouse) come from the phone's own accessibility services, which our PWA must work with, not replace.
- **Vibration and visual alerts, and captions,** for Deaf men.
- **Sign language: these repos recognise ASL or static letters, not South African Sign Language.** None is usable for SASL; SASL needs its own data and Deaf community involvement.
- **Don't copy:** facial emotion recognition (VizAid) conflicts with our no-profiling stance; the cloud-AI camera apps send images offshore.

**Debugging and low-data libraries** (okhttp, glide, fresco, SDWebImage, leakcanary, Tencent Mars, bundletool, network-connection-class, Android-Debug-Database, remote-logcat, spy-debugger, HTTP Toolkit, Flipper):
- They're native, so they don't apply to the PWA directly.
- The web equivalents are what matter for B7: service-worker caching, right-sized images, and testing on a throttled connection.

### Don't use
- **chisel:** a tunnel for getting through firewalls. A risk on our servers, with no purpose here.
- **Orodruin** ("the whole world, live" OSINT), **OpenFoundry**, **TacticalMesh**, the **Palantir SDK** and **awesome-edge-ai**: defence and surveillance tools. They conflict with a privacy-first men's app; our offline-first design already covers what "DDIL" means for us.
- **Reticulum:** mesh radio networking, not usable in a PWA, and its licence bars AI-dataset use.
- **The 7 blockchain repos:** no fit. A permanent ledger clashes with a man's right to have his data deleted.
- **Supabase and Expo:** we already run our own Postgres, and Expo would mean a rewrite away from the PWA.
- **course-video-manager:** no licence.
- **OpenMontage:** AGPL and paid providers. If we want course videos, record them simply.
- **OpenViking, ouroboros, reticle, everything-claude-code, quemsah's list, img2threejs, caliper:** agent or 3D tooling with no clear MCSA job. Several reference many paid APIs.
- **The pentest agents** (Strix, PentestGPT, jassics' marketplace, the 817-skill library):
  - not now, because they need paid AI keys and authorised targets;
  - **they don't replace the independent pen test** already on the operator's list.
  - If used later: only against our own staging, with written scope.

## Combinations worth it
1. **Quality and safety (free):** Playwright journeys and accessibility checks, plus Trail of Bits review, plus test-first skills. Aimed first at the 6 crisis-path fixes.
2. **Gatherings (needs a §12 decision):** owncast or mediamtx, audio-first, with recordings in Courses. This is brotherhood's side door at scale, without a data penalty.
3. **Our languages, spoken (needs licences and review):** a VoiceStudio studio workflow for fixed messages, native-speaker reviewed.
4. **Post-quantum (no new code):** the Node 22.20+ and TLS check.

## Sources
- [Cloudflare: PQC support (updated 24 Jun 2026)](https://developers.cloudflare.com/ssl/post-quantum-cryptography/pqc-support/)
- [Dubey & Varshney, Measurement Study of Post-Quantum Readiness of Internet: 2026 (arXiv 2606.16473)](https://arxiv.org/pdf/2606.16473)
- Each repo's own README, LICENSE and config, at the commits in `summary.tsv`.
