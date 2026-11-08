# MCSA Resource Catalogue — safety and cost results

All 206 resources, built 1 Nov 2026 from the Resource Catalogue data. Results written 27–31 Oct 2026; not re-checked, links not re-opened. Security = static scan only (nothing installed or run). The 12 rows added 31 Oct have not had a second check.

## Cybersecurity (21)

### [Arc Network docs: opt-in privacy (Arc Privacy Sector)](https://docs.arc.io/arc/concepts/opt-in-privacy)
- Website · **Our verdict:** Study only
- Circle's Arc network docs on its planned privacy layer (APS). We borrowed design ideas for MCSA's own security, not the blockchain.
- **Safety:** Study only — Ideas only; nothing on a blockchain.
- **Security scan:** Not scanned — Documentation only.
- **Cost:** Free — Free to read.
- **Free alternative:** already free

### [Arc Privacy Sector whitepaper (8 Jun 2026)](https://6778953.fs1.hubspotusercontent-na1.net/hubfs/6778953/PDFs/Whitepapers/Arc_Privacy_Sector%20(5).pdf)
- Document · **Our verdict:** Study only
- Circle's whitepaper describing the APS privacy design.
- **Safety:** Study only — Ideas only.
- **Security scan:** Not scanned — A PDF document.
- **Cost:** Free — Free to read.
- **Free alternative:** already free

### [Bowmans: POPIA and AI (6 Aug 2026)](https://bowmanslaw.com/insights/south-africa-ai-in-the-workplace-2-of-6-popia-considerations/)
- Source used to check · **Our verdict:** Study only
- Summary of POPIA s71 on automated decisions (secondary source).
- **Safety:** Safe to use — Used as evidence only.
- **Security scan:** Not scanned — A reference, not code.
- **Cost:** Free — Free to read.
- **Free alternative:** already free

### [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill)
- Repo · **Our verdict:** Consider (needs operator decision)
- A skill that turns a coding agent into a security auditor: reconnaissance, coverage-led hunting by isolated agents, fresh verifiers that try to disprove each finding, then a report.
- **Safety:** Use with conditions — Run on our own code only, read every skill file first, and keep findings in the defect register. Copying the skill is a §12.3 decision like the other skills.
- **Security scan:** Clean — Commit c1c8a8c (14 Sep 2026). 0 secrets, no lockfile, no hidden characters; 3 pattern hits are attack-class text and test runners.
- **Cost:** Free — Free; costs agent tokens.
- **Free alternative:** already free

### [efij/awesome-claude-code-security](https://github.com/efij/awesome-claude-code-security)
- Repo · **Our verdict:** Study only
- A curated list of about 200 links on securing Claude Code: hardening, sandboxing, hooks, MCP security, prompt injection, secrets, CI/CD and supply chain.
- **Safety:** Study only — Safe to read. Treat every linked tool as unscanned and data, not instructions; any tool we take from it goes through the same scan and §12 approval.
- **Security scan:** Clean — Commit 27230a5 (12 Mar 2026). 0 secrets hits, no lockfiles, no hidden characters. The 2 pattern hits are links to Anthropic's data-usage docs.
- **Cost:** Free — The list is free. Some linked tools may be paid; that wasn't checked.
- **Free alternative:** already free

### [gitleaks/gitleaks](https://github.com/gitleaks/gitleaks)
- Repo · **Our verdict:** Adopted
- A command-line tool that finds secrets (passwords, API keys, tokens) in git repos, files or stdin; it can run as a pre-commit hook or GitHub Action.
- **Safety:** Safe to use — Dev-time only; nothing ships to men. With new features stopped, keep it patched and review again if detection gaps appear. Betterleaks is a candidate, not a finding.
- **Security scan:** Not fully scanned — Top-level check only of the repo (licence, README, SECURITY.md at commit 5f6ec56). The release binary we ran was checked against its published checksum. SECURITY.md uses GitHub private vulnerability reporting.
- **Cost:** Free — No cost in the README.
- **Free alternative:** already free

### [google/osv-scanner](https://github.com/google/osv-scanner)
- Repo · **Our verdict:** Adopted
- Command-line scanner that matches a project's lockfiles, container images and Linux OS packages against the open OSV.dev vulnerability database.
- **Safety:** Safe to use — Dev-time and CI only; nothing ships to men. Per its README it sends dependency names, versions and file hashes, and no source code; use --offline to keep even that local.
- **Security scan:** Not fully scanned — Batch 2 checked top-level files and licence only (commit c9c5077, 28 Oct 2026). Separately, the osv-scanner 2.2.2 binary we used was checked against its published checksum.
- **Cost:** Free — No licence fee; runs on our own CI.
- **Free alternative:** already free

### [GreyDGL/PentestGPT](https://github.com/GreyDGL/PentestGPT)
- Repo · **Our verdict:** Don't use
- AI agent that runs penetration tests and CTF challenges by driving Claude Code or Codex through recon, exploit and report stages (USENIX Security 2024, the repo says).
- **Safety:** Do not use — Not now: if ever used, only on our own staging with written scope and telemetry off. Our batch-2 doc says it needs a paid key for every run; the legacy local-Ollama mode is a free exception.
- **Security scan:** Issues found — 0 secrets hits. osv: 8 critical, 25 high, 25 medium groups across its whole toolchain. Dockerfile pipes remote install scripts into a shell; Claude Code backend uses bypassPermissions.
- **Cost:** Needs a paid service — Main agent needs an installed, authenticated Claude Code or Codex CLI (paid accounts; pricing not checked); legacy mode takes paid API keys or a free local Ollama model.
- **Free alternative:** OWASP ASVS review plus our Playwright and chaos tests (our toolkit); OWASP ZAP as a free scanner candidate, not scanned: https://www.zaproxy.org/

### [jassics/awesome-claude-security](https://github.com/jassics/awesome-claude-security)
- Repo · **Our verdict:** Don't use
- Claude Code plugin marketplace with 45 security plugins (110 skills, per README), from threat modelling and OWASP web/API review to red-team, OSINT and CISO roles.
- **Safety:** Use with conditions — I partly disagree with our verdict: PRIVACY.md says the plugins run inside the Claude Code session with no backend, so 'paid AI keys' looks weak. The other reasons hold: offensive plugins only against our staging with written scope, read each skill first, leave the hook off; it doesn't replace the independent pen test.
- **Security scan:** Clean — Commit d37ebf9: osv scanned requirements-docs.txt (34 packages), 0 vulnerability groups. The 1 secrets hit is prose ('API9: shadow/zombie') in an OWASP API skill, a false positive. The 67 pattern hits are security teaching text and Semgrep rules. One hook runs a local Python guard before Bash.
- **Cost:** Free — No licence fee; runs inside Claude Code, whose own cost applies. Some plugins drive third-party CLIs (e.g. agentscanner) installed separately.
- **Free alternative:** already free

### [jpillora/chisel](https://github.com/jpillora/chisel)
- Repo · **Our verdict:** Don't use
- Single Go binary that tunnels TCP/UDP over HTTP, secured with SSH; its README says it is 'mainly useful for passing through firewalls'.
- **Safety:** Do not use — No MCSA purpose; a firewall tunnel on our Fly.io servers would weaken our own perimeter.
- **Security scan:** Issues found — Commit 5ee6c74: 0 secrets, 0 hidden characters. 24 unscored vulnerability groups: Go stdlib 1.27.0 (14, from the go.mod toolchain line), golang.org/x/net 0.57.0 (7), x/crypto 0.55.0 (3). Pattern hits are the curl | bash install line in README and TASKS.md.
- **Cost:** Free — No licence fee.
- **Free alternative:** already free

### [Mukul975/Anthropic-Cybersecurity-Skills](https://github.com/Mukul975/Anthropic-Cybersecurity-Skills)
- Repo · **Our verdict:** Don't use
- A library of 818 agent skill folders for security work (forensics, threat hunting, red team, pentest), mapped to MITRE ATT&CK, NIST CSF and four other frameworks. Its README says it is a community project, not affiliated with Anthropic.
- **Safety:** Do not use — Offensive tooling, and its skill files are instructions to an agent. It needs authorised targets and written scope. Our doc gives 'needs paid AI keys' as one reason; strictly, the library is plain text and the cost comes from the agent that runs it. The verdict stands either way.
- **Security scan:** Issues found — 71 secrets hits (35 curl auth header, 24 generic API key, 9 curl auth user, 3 JWT), all inside skill folders such as a mass-assignment and a JWT 'none' attack skill; they look like examples, but each value was not checked. No lockfiles, so no vulnerability scan. 4 hidden-character files: 3 are in prompt-injection and tool-poisoning detection skills (deliberate test content), 1 is a byte-order mark in tools/skill_frontmatter.py (benign).
- **Cost:** Free core, paid parts — The skills are free. Many name commercial tools: Burp Suite Professional in 46 skill folders, Splunk in about 159, a SHODAN_API_KEY in 6. The repo doesn't state their prices.
- **Free alternative:** Trail of Bits skills (https://github.com/trailofbits/skills, adopted in our toolkit) with OWASP ASVS; OWASP ZAP (https://github.com/zaproxy/zaproxy) is a free scanner candidate, not scanned, and its link was not confirmed in this check

### [OSV vulnerability database](https://osv.dev)
- Source used to check · **Our verdict:** Study only
- The open database behind osv-scanner, used for every vulnerability count in this list.
- **Safety:** Safe to use — Used as evidence only.
- **Security scan:** Not scanned — A reference, not code.
- **Cost:** Free — Free to read.
- **Free alternative:** already free

### [OWASP/ASVS](https://github.com/OWASP/ASVS)
- Repo · **Our verdict:** Adopted
- An open standard of security requirements for designing, building and testing web apps and web services. README says the latest stable version is 5.0.0 (dated May 2025).
- **Safety:** Safe to use — Reference material only; nothing runs.
- **Security scan:** Clean — 0 secrets, no vulnerable packages found. The one hidden-character file is a zero-width space in a Chinese glossary (benign). Pattern hits are requirement text about dangerous functions.
- **Cost:** Free — Free to read and use; CC BY-SA requires credit and share-alike.
- **Free alternative:** already free

### [OWASP/mastg](https://github.com/OWASP/mastg)
- Repo · **Our verdict:** Study only
- A manual for mobile app security testing and reverse engineering. It describes how to test the MASWE weaknesses that line up with MASVS controls.
- **Safety:** Safe to use — A document to read, not code to run.
- **Security scan:** Not fully scanned — Only the licence and README were checked (top-level clone); no secrets or vulnerability scan was run.
- **Cost:** Free — Free to read; CC BY-SA requires credit and share-alike.
- **Free alternative:** already free

### [OWASP/masvs](https://github.com/OWASP/masvs)
- Repo · **Our verdict:** Study only
- Baseline security and privacy requirements for mobile apps, usable as a metric, as guidance and as a procurement baseline. It pairs with MASWE and MASTG.
- **Safety:** Safe to use — A document to read, not code to run.
- **Security scan:** Clean — 0 secrets, no lockfiles, 0 pattern hits, 0 hidden characters.
- **Cost:** Free — Free to read; CC BY-SA requires credit and share-alike.
- **Free alternative:** already free

### [semgrep/semgrep](https://github.com/semgrep/semgrep)
- Repo · **Our verdict:** Adopted
- A static analysis tool that finds bug and security patterns in source code using rules written like code. Runs locally and in CI.
- **Safety:** Use with conditions — Run it with local rule files and --metrics off so nothing leaves our machine. It's one guardrail layer and doesn't replace Trail of Bits review, tests or the independent pen test. Installing it still needs §12.3 approval.
- **Security scan:** Not fully scanned — The 13 secrets hits are false positives: test files, test rules, a fake settings block in E2E test code, and pinned GitHub Action commit hashes. The 7 hidden-character files are benign (byte-order marks in C# tests; zero-width and direction marks in a perf-test Swagger bundle). The osv scan didn't finish (empty result), so vulnerabilities aren't checked. The 1,544 pattern hits are spread across rules, tests, CLI source and its telemetry library, and weren't hand-checked.
- **Cost:** Free core, paid parts — Community Edition is free. The README promotes the paid AppSec Platform, Pro rules and Pro engine; prices aren't stated in the repo.
- **Free alternative:** Semgrep Community Edition (this repo) plus Trail of Bits skills (https://github.com/trailofbits/skills) plus our own tests. This is the toolkit's free route, and it accepts that cross-file bugs get missed.

### [snyk/cli](https://github.com/snyk/cli)
- Repo · **Our verdict:** Don't use
- A command-line client for Snyk's cloud service. It scans dependencies, code, containers and infrastructure config for vulnerabilities.
- **Safety:** Do not use — Sending our dependency and code details to a third-party account isn't needed. osv-scanner does the vulnerable-package job for free and locally.
- **Security scan:** Not fully scanned — All 27 secrets hits are under test/ (fixtures such as fake AWS tokens, JWTs and an expired localhost key). All 48 hidden-character files are byte-order marks in test files. The osv scan failed (fixture parse errors and a network timeout), so vulnerabilities aren't checked. The 305 pattern hits are mostly test fixtures and go.sum files, not hand-checked.
- **Cost:** Needs a paid service — The CLI code is free, but it only works with a Snyk account. Our toolkit lists it as tiered or paid. Prices and any free tier aren't stated in the repo, so not confirmed.
- **Free alternative:** osv-scanner (https://github.com/google/osv-scanner), as chosen in the Build Toolkit.

### [sterrasec/apk-medit](https://github.com/sterrasec/apk-medit)
- Repo · **Our verdict:** Study only
- A memory search and patch tool for debuggable Android apps that needs no root. The README says it was made for mobile game security testing (checking whether memory edits can cheat a game).
- **Safety:** Study only — Use only on our own apps. The lesson for MCSA: never trust values computed in the browser (Man Power, challenge results). The server must check them.
- **Security scan:** Not fully scanned — Top-level files and licence only (no secrets, vulnerability or pattern scan). Installing it means pushing a release binary (or one you build) to a device with adb.
- **Cost:** Free — Free and open source.
- **Free alternative:** already free

### [sterrasec/ipa-medit](https://github.com/sterrasec/ipa-medit)
- Repo · **Our verdict:** Study only
- The iOS version of apk-medit: a memory search and patch tool for re-signed iOS apps that needs no jailbreak, made for mobile game security testing.
- **Safety:** Study only — Our docs don't name it individually; I've given it the same verdict as apk-medit, which our docs do name. The lesson is the same: the server validates everything the client sends.
- **Security scan:** Not fully scanned — Top-level files and licence only (no secrets, vulnerability or pattern scan).
- **Cost:** Free — Free and open source. Needs an Apple iOS development certificate, whose cost isn't stated in the repo.
- **Free alternative:** already free

### [trailofbits/skills](https://github.com/trailofbits/skills)
- Repo · **Our verdict:** Adopted
- A Claude Code and Codex plugin marketplace of 46 security plugins: code auditing, insecure-defaults and supply-chain audits, Semgrep and CodeQL help, property-based and mutation testing.
- **Safety:** Use with conditions — Load only the plugins we need, read each SKILL.md first, and leave the hooks off. Skip culture-index: it interprets people's personality surveys, which has nothing to do with code review.
- **Security scan:** Issues found — All 4 secrets hits are truncated or placeholder example tokens in one reference doc (firebase-apk-scanner vulnerabilities.md), not real keys. All 41 vulnerability groups (5 critical, 26 high, 10 medium) come from one package, pillow 12.3.0, in culture-index's uv.lock, which we don't need. Three files contain zero-width characters, all benign (emoji joiners in a Swift example, zero-width spaces in two format docs). The .meta summary says 0 such files; the detailed list shows 3.
- **Cost:** Free — No paid service found in our scan.
- **Free alternative:** already free

### [usestrix/strix](https://github.com/usestrix/strix)
- Repo · **Our verdict:** Don't use
- Autonomous AI pentest agents that run your app in a Docker sandbox, try real exploits and write proof-of-concept reports and fixes.
- **Safety:** Do not use — Not now. It runs real attacks, and its README says to use it only on systems you own or have explicit written permission to test. It sends code to an LLM provider unless run locally. It doesn't replace the independent pen test. If used later: only against our own staging, with written scope and telemetry off.
- **Security scan:** Issues found — 2 secrets hits: a PostHog public project key (phc_) in its own telemetry code, the kind meant to ship in client code, so not treated as a leak; and a false positive in a Grafana skill doc. Vulnerability groups: 9 critical, 65 high, 51 medium, 7 low, 70 unscored, across uv.lock, a Go TUI and a viewer front end. No hidden characters.
- **Cost:** Needs a paid service — The code is free, but every run needs an LLM API key (pay-per-token) unless run on a local model. Strix Cloud and Enterprise are paid tiers (pricing not checked).
- **Free alternative:** OWASP ASVS review with Trail of Bits skills (https://github.com/OWASP/ASVS, https://github.com/trailofbits/skills), plus our own Playwright and chaos tests. Strix's own local mode through Ollama (https://ollama.com) is free but weaker, its docs say.

## Debugging and low-data (native) (20)

### [amitshekhariitbhu/Android-Debug-Database](https://github.com/amitshekhariitbhu/Android-Debug-Database)
- Repo · **Our verdict:** Study only
- An Android debug-build library that lets a developer view, edit, query and download an app's databases and shared preferences from a laptop browser over the local network.
- **Safety:** Study only — Shipping it in a release build would expose all app data to anyone on the same Wi-Fi. That isn't relevant to MCSA as long as it stays a study item.
- **Security scan:** Clean — Full scan at commit bf149df (5 Feb 2026): 0 secrets hits, 0 pattern hits, 0 hidden-character files. There are no Gradle lockfiles, so its dependencies were not checked for vulnerabilities.
- **Cost:** Free — No licence fee. The README links the author's Outcome School programmes (whether they cost money is not stated there); the library itself is free.
- **Free alternative:** already free

### [bumptech/glide](https://github.com/bumptech/glide)
- Repo · **Our verdict:** Study only
- An Android library that loads and caches images, GIFs and video stills so long image lists scroll smoothly.
- **Safety:** Study only — Nothing would ship to men. Use the ideas only (caching and image sizing for low data, barrier B7).
- **Security scan:** Not fully scanned — Top-level files only (commit bfc5670, 28 Oct 2026). No secrets or vulnerability scan was run. A debug.keystore and two .enc (encrypted) credential files sit at the top level; I did not open or verify them.
- **Cost:** Free — No licence fee and no paid service found in what we read.
- **Free alternative:** already free

### [facebook/flipper](https://github.com/facebook/flipper)
- Repo · **Our verdict:** Study only
- A desktop debugging platform for iOS and Android apps (and JS apps in the browser or Node), with a plugin API.
- **Safety:** Study only — A dev-time debugging tool for native apps; nothing ships to men. Browser DevTools covers the same job for a PWA.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, file list at commit 1ce504a). No secrets or vulnerability scan was run.
- **Cost:** Free — No cost found in the README.
- **Free alternative:** already free

### [facebook/fresco](https://github.com/facebook/fresco)
- Repo · **Our verdict:** Study only
- An Android library that loads and displays images, with placeholders and a two-level memory and disk cache.
- **Safety:** Study only — Its ideas (placeholders, caching, progressive images) map to service-worker caching and right-sized images for barrier B7 (data cost).
- **Security scan:** Not fully scanned — Top-level check only (licence, README, file list at commit 3b8b116). No secrets or vulnerability scan was run.
- **Cost:** Free — No cost found in the README.
- **Free alternative:** already free

### [facebook/network-connection-class](https://github.com/facebook/network-connection-class)
- Repo · **Our verdict:** Study only
- An Android library that listens to the app's own traffic, measures download bandwidth and sorts the connection into quality classes so the app can adapt.
- **Safety:** Study only — Native and old. The idea fits B7: in the PWA, adapt to slow connections and test on a throttled network.
- **Security scan:** Clean — Full scan: 0 secrets, 0 risky pattern lines, 0 hidden-character files. osv-scanner found no lockfiles, so dependencies were not checked for known vulnerabilities.
- **Cost:** Free — No cost found.
- **Free alternative:** already free

### [google/battery-historian](https://github.com/google/battery-historian)
- Repo · **Our verdict:** Study only
- A tool that reads Android bug reports and shows battery-related events on a timeline, with per-app metrics and A/B comparison of two reports (README).
- **Safety:** Study only — Old and native-only. Bug reports hold device data, so never feed it real men's phones. The idea that carries over is keeping the PWA light on battery.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, file list at commit d2356ba, 2017). No secrets or vulnerability scan was run.
- **Cost:** Free — No cost found.
- **Free alternative:** already free

### [google/bundletool](https://github.com/google/bundletool)
- Repo · **Our verdict:** Study only
- Google's tool for building and handling Android App Bundles and SDK Bundles: makes APK sets, extracts the APKs a device needs, extracts device specs and checks code transparency.
- **Safety:** Study only — The idea that carries over is only sending each device what it needs: a size budget enforced in CI and lean service-worker caches.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, file list at commit 586a43a). No secrets or vulnerability scan was run.
- **Cost:** Free — No cost found in the README.
- **Free alternative:** already free

### [grab/app-sizer](https://github.com/grab/app-sizer)
- Repo · **Our verdict:** Study only
- Gradle plugin and command-line tool that breaks down an Android app's download size by module, library, team and large files.
- **Safety:** Study only — Native tooling; nothing to install for MCSA. The idea carries over: a size budget enforced in CI.
- **Security scan:** Not fully scanned — Batch 2 checked top-level files and licence only (commit b7da686, 25 Aug 2026).
- **Cost:** Free — No licence fee; the HTML report needs no server, the optional InfluxDB/Grafana dashboard would.
- **Free alternative:** already free

### [hrkdevkits/Performance-Monitoring](https://github.com/hrkdevkits/Performance-Monitoring)
- Repo · **Our verdict:** Study only
- Small Android SDK that reports app start time, frame drops, ANRs (frozen main thread), memory and network latency through one callback.
- **Safety:** Study only — No licence means we can read it but not reuse its code. Browser performance APIs and our self-hosted OpenTelemetry cover the same ideas.
- **Security scan:** Not fully scanned — Batch 2 checked top-level files only (commit f9101a4, 7 Feb 2026). No secrets or vulnerability scan; only a quick source grep for network code.
- **Cost:** Free — No price stated; not licensed for reuse.
- **Free alternative:** already free

### [httptoolkit/httptoolkit](https://github.com/httptoolkit/httptoolkit)
- Repo · **Our verdict:** Study only
- Desktop tool that intercepts, inspects, mocks and rewrites HTTP(S) traffic from browsers, Node, Android and more. This repo is the umbrella and issue tracker; the code lives in sibling repos.
- **Safety:** Study only — Dev-time debugging only, on test data and staging. Our toolkit already covers failure injection with chaos-maker and Toxiproxy.
- **Security scan:** Clean — Full scan of this repo (commit bb579a8, 4 Feb 2026): 0 secrets, no lockfiles, 0 pattern hits, 0 hidden characters. It only holds a README, SECURITY.md and a demo image; the UI, server, Android and desktop repos were not scanned.
- **Cost:** Free core, paid parts — README says it is funded by Pro users and links get-pro; a free edition is implied but not described, and no prices are in the repo.
- **Free alternative:** Mockttp (https://github.com/httptoolkit/mockttp), the standalone proxy library the README names for testing; its exact licence not confirmed from this repo.

### [llnl/caliper](https://github.com/llnl/caliper)
- Repo · **Our verdict:** Don't use
- A C/C++/Fortran/Python library for marking code regions and measuring performance in supercomputing (HPC) programs.
- **Safety:** Study only — Nothing unsafe found; it simply has no use in a SvelteKit PWA.
- **Security scan:** Not fully scanned — 0 secrets hits, no hidden characters. 6 pattern lines are build and test scripts starting subprocesses (benign). No lockfile, so no vulnerability check.
- **Cost:** Free — No paid service found.
- **Free alternative:** already free

### [luckysunle/App-Size-Optimization](https://github.com/luckysunle/App-Size-Optimization)
- Repo · **Our verdict:** Study only
- Titled as a personal write-up on shrinking iOS app size (README is one line in Chinese), but the repo holds no actual content.
- **Safety:** Study only — Nothing to run. The idea that carries over is our own: a size budget enforced in CI.
- **Security scan:** Not fully scanned — Licence and README check only (top-only scan). The repo contains just README, LICENSE and .gitignore.
- **Cost:** Free — No paid service.
- **Free alternative:** already free

### [measure-sh/measure](https://github.com/measure-sh/measure)
- Repo · **Our verdict:** Don't use
- An open-source crash and performance monitor for mobile apps (Android, iOS, Flutter, React Native), with session replays, bug reports and user journeys.
- **Safety:** Do not use — Our toolkit says it sends data out; self-hosting would avoid that, but recording men's sessions and screens is still wrong for MCSA, and it's mobile-only.
- **Security scan:** Issues found — 33 secrets hits: 13 OpenAPI examples, test files, sample session data and demo-app SDK keys (not confirmed whether live), plus a throwaway Ethereal test-mail login in self-host/config.sh. Vulnerability groups: 3 critical, 37 high, 44 medium, 5 low, 45 unscored, across the whole toolchain.
- **Cost:** Free core, paid parts — Self-hosted software is free but needs servers; Measure Cloud is the hosted option (README) and its pricing was not confirmed.
- **Free alternative:** OpenTelemetry, self-hosted (approved 29 Sept in our toolkit): https://opentelemetry.io

### [meitu/MTHawkeye](https://github.com/meitu/MTHawkeye)
- Repo · **Our verdict:** Study only
- Meitu's iOS profiling and debugging toolkit: memory, main-thread slowness, network records, energy and graphics plugins.
- **Safety:** Study only — Don't run setup.sh. Ideas that carry over: watch for leaks and slow main-thread work, which in the browser means Playwright traces and DevTools.
- **Security scan:** Not fully scanned — Licence and README check only (top-only checkout of a 595-file repo); no secrets or vulnerability scan was run.
- **Cost:** Free — No paid service found.
- **Free alternative:** already free

### [mobiledevpro/remote-logcat](https://github.com/mobiledevpro/remote-logcat)
- Repo · **Our verdict:** Study only
- Android library that sends app debug and error logs to the author's hosted web log viewer.
- **Safety:** Do not use — Our verdict is study only (native debugging library). As code it must never be used: it would send men's data offshore unencrypted. Our monitoring choice is self-hosted OpenTelemetry.
- **Security scan:** Issues found — gitleaks 0, no hidden characters; osv could not run (no lockfiles). NetworkHelper.java posts logs plus device model and user login to http://api.mobile-dev.pro/applog/api, with the token in the URL, unencrypted.
- **Cost:** Free — No price is stated in the repo; it only works with the author's hosted service, whose cost and current status are not confirmed.
- **Free alternative:** already free

### [SDWebImage/SDWebImage](https://github.com/SDWebImage/SDWebImage)
- Repo · **Our verdict:** Study only
- An iOS/macOS library that downloads images in the background and caches them in memory and on disk.
- **Safety:** Study only — Native library; the web equivalents (service-worker caching, right-sized images) are what matter for data costs (B7).
- **Security scan:** Not fully scanned — Top-level files only (licence and README); no secrets, vulnerability or pattern scan was run on the code.
- **Cost:** Free — No licence fee; no paid service found in the README.
- **Free alternative:** already free

### [square/leakcanary](https://github.com/square/leakcanary)
- Repo · **Our verdict:** Study only
- A memory-leak detection library for Android apps.
- **Safety:** Study only — A native library. The lesson that carries over is to check for memory leaks in the PWA with the browser's own dev tools on low-end phones.
- **Security scan:** Not fully scanned — Top-level files and licence only (no secrets, vulnerability or pattern scan).
- **Cost:** Free — Free and open source.
- **Free alternative:** already free

### [square/okhttp](https://github.com/square/okhttp)
- Repo · **Our verdict:** Study only
- An HTTP client for Android and the JVM, with HTTP/2, connection pooling, gzip, response caching and quiet recovery from connection problems.
- **Safety:** Study only — Its ideas carry over to B7 (data cost): cache responses, compress them, and retry on flaky connections. In the PWA that means the service worker and the server's compression, not this library.
- **Security scan:** Not fully scanned — Top-level files and licence only (no secrets, vulnerability or pattern scan).
- **Cost:** Free — Free and open source.
- **Free alternative:** already free

### [Tencent/mars](https://github.com/Tencent/mars)
- Repo · **Our verdict:** Study only
- WeChat's cross-platform C++ networking and logging library (STN signalling, SDT network checks and the Xlog logger).
- **Safety:** Study only — Native; the lesson for us is keeping messages small and testing on a throttled connection (B7).
- **Security scan:** Not fully scanned — Top-level files only (licence, README, a build script); no secrets, vulnerability or pattern scan was run on the code. LICENSE lists OpenSSL 1.0.2h, an old version; not checked further.
- **Cost:** Free — No licence fee; no paid service found in the README.
- **Free alternative:** already free

### [wuchangming/spy-debugger](https://github.com/wuchangming/spy-debugger)
- Repo · **Our verdict:** Don't use
- A man-in-the-middle proxy that lets a developer inspect and debug web pages and webviews on a phone, including HTTPS traffic, from a PC on the same Wi-Fi.
- **Safety:** Do not use — It reads HTTPS by having you install a root certificate on the phone, which weakens that phone's security. With 13 critical groups and no updates since 2021, it is a risk with no MCSA job.
- **Security scan:** Issues found — 0 secrets; 0 hidden-Unicode files. OSV (yarn.lock): 13 critical, 78 high, 55 medium, 9 low, 11 unscored groups. 75 pattern hits: child_process calls that open a local browser tab, and eval() inside the bundled weinre debugger; how weinre works, not malicious-looking.
- **Cost:** Free — Free npm package; nothing paid found in the repo.
- **Free alternative:** already free

## Accessibility and assistive tech (19)

### [aamba/Aamba](https://github.com/aamba/Aamba)
- Repo · **Our verdict:** Study only
- A 2019 Android app built on the TensorFlow Lite object-detection example, meant to tell blind users where objects are by voice or vibration; only the basic app is ticked done.
- **Safety:** Study only — Never install the committed APKs; ideas only (vibration and spoken position cues).
- **Security scan:** Clean — 0 secrets hits, no risky patterns, no hidden characters. No lockfiles, so osv could not check dependencies. The committed APKs were not analysed.
- **Cost:** Free — No paid service found.
- **Free alternative:** already free

### [ayxse/MotionScroll](https://github.com/ayxse/MotionScroll)
- Repo · **Our verdict:** Study only
- An Android app that scrolls the screen when you tilt your head, using the front camera, Google ML Kit face detection and Android's Accessibility Service.
- **Safety:** Study only — The lesson for us is that hands-free control comes from the phone's own accessibility services, and our PWA must work with them, not replace them. It needs camera, overlay and accessibility permissions.
- **Security scan:** Clean — Full scan at commit 049fd4c (20 Jul 2025): 0 secrets hits, 0 pattern hits, 0 hidden-character files. There are no Gradle lockfiles, so its dependencies were not checked for vulnerabilities.
- **Cost:** Free — No licence fee. The README says ML Kit face detection runs on-device; no paid service is mentioned.
- **Free alternative:** already free

### [bearcatsdev/adab-android](https://github.com/bearcatsdev/adab-android)
- Repo · **Our verdict:** Study only
- An Android app from a Binus University (Indonesia) team for hearing-impaired students in online classes: the speaker's phone turns speech into text with Android's SpeechRecognizer and sends it to students through the project's server. The README links a paper.
- **Safety:** Study only — Supports our captions idea for Deaf men. It's not SASL and not in our languages, so only the design lesson carries over.
- **Security scan:** Clean — Full scan at commit e9680f9 (28 Jan 2021): 0 secrets hits, 0 pattern hits, 0 hidden-character files. It commits an encrypted signing keystore (default.jks.enc) that is decrypted in CI with Travis secrets; no key was exposed. There are no Gradle lockfiles, so its old dependencies were not checked for vulnerabilities.
- **Cost:** Free — No licence fee and no paid API found. It uses the phone's built-in speech recognizer.
- **Free alternative:** already free

### [IhabBendidi/HandyVoice](https://github.com/IhabBendidi/HandyVoice)
- Repo · **Our verdict:** Study only
- Old Android e-learning app teaching ASL and job skills to Deaf and mute users.
- **Safety:** Study only — Never copy or reuse the exposed key, and don't install the APK linked from Google Drive.
- **Security scan:** Issues found — 1 gitleaks hit: a Google API key committed in the Firebase config app/google-services.json (looks real, not a fixture; value not copied). osv found no lockfiles, so no vulnerability scan.
- **Cost:** Free — Free to read; nothing to pay.
- **Free alternative:** already free

### [IIT-PAVIS/BlindApp](https://github.com/IIT-PAVIS/BlindApp)
- Repo · **Our verdict:** Study only
- Android app plus Flask server that describes scenes to blind users with vision AI, with TalkBack support and a smart-cane hardware design.
- **Safety:** Study only — Study the screen-reader-first design; location tracking and camera upload don't fit MCSA.
- **Security scan:** Clean — 1 gitleaks hit is a placeholder key in a localhost curl example. osv: 4 medium, 1 unscored group in requirements.txt (whole toolchain).
- **Cost:** Free core, paid parts — Default local Ollama is free; optional GPT-4 Vision needs a paid OpenAI key.
- **Free alternative:** Its own default local Ollama mode (the repo says).

### [kiyoshi2000/Poleproject](https://github.com/kiyoshi2000/Poleproject)
- Repo · **Our verdict:** Study only
- A Flutter phone app that reads static sign-language (ASL) letters from the camera and shows them as text, using a TensorFlow Lite model on the phone.
- **Safety:** Study only — No licence, so ideas only. Lesson that carries over: on-device processing keeps a man's camera images on his phone.
- **Security scan:** Clean — 0 secrets hits, 0 known vulnerabilities across the 90 packages in pubspec.lock, no risky patterns, no hidden characters.
- **Cost:** Free — No paid API found; the model runs on the phone.
- **Free alternative:** already free

### [knightafter/Blind-Nav-Android-App-for-Blind-persons](https://github.com/knightafter/Blind-Nav-Android-App-for-Blind-persons)
- Repo · **Our verdict:** Study only
- An Android app for blind users that sends camera frames to Google Gemini and speaks back navigation hints, answers and read-out text.
- **Safety:** Study only — Don't copy: it sends images offshore and turns off content safety filters. Putting the API key in app code would expose it.
- **Security scan:** Not fully scanned — 0 secrets hits (key fields are placeholders), no risky patterns, no hidden characters. No Gradle lockfile, so no vulnerability check was possible.
- **Cost:** Needs a paid service — README says a Gemini API key is mandatory; per-call pricing not confirmed here.
- **Free alternative:** IKSHA, an on-device Android assistant with camera narration (GPL-3.0 or later; README says data stays on the phone, only a model-update check and opt-in web search go online): https://github.com/SidhaarthShree07/IKSHA

### [MahmoudNamNam/VisionAid](https://github.com/MahmoudNamNam/VisionAid)
- Repo · **Our verdict:** Study only
- Python/FastAPI backend for blind users: object detection (YOLOv5), scene recognition, OCR and safety alerts; the README also describes Gemini voice commands and a Flutter app.
- **Safety:** Study only — Our batch-2 doc groups it with cloud-AI apps; the static check found no Gemini call in the Python code, so that cost claim is README-only. Camera images offshore would breach our privacy stance.
- **Security scan:** Issues found — 0 secrets hits. osv: 7 critical, 46 high, 26 medium, 1 low groups in requirements.txt. Bundled .pt/.pth weights loaded via pickle, and torch.hub.load pulls ultralytics/yolov5 with trust_repo=True.
- **Cost:** Free core, paid parts — Detection and OCR run locally; the README's Gemini voice feature would need a Google API account (not found in code, pricing not checked).
- **Free alternative:** On-device speech as in Dicio (offline Vosk): https://github.com/DicioTeam/dicio-android

### [MohammadHelaly/helprr](https://github.com/MohammadHelaly/helprr)
- Repo · **Our verdict:** Study only
- A React Native/Expo phone app for blind and Deaf people: speech-to-text, read-aloud and on-device object detection through the camera, in English and Arabic.
- **Safety:** Study only — Camera and microphone app for disabled users. The on-device-first idea carries over to MCSA; the code doesn't. Its README still has to confirm whether speech and detection stay fully on the device.
- **Security scan:** Issues found — 0 secrets hits, no hidden characters. osv found 1 critical, 47 high, 14 medium and 1 low vulnerability groups, all in package-lock.json (the whole Expo/React Native toolchain, not only code that ships). A postinstall script runs patch-package (applies 3 local patches).
- **Cost:** Free — No paid API found; README says no environment variables are required and lists no paid services.
- **Free alternative:** already free

### [NITISH-R-G/ScreenSaathi](https://github.com/NITISH-R-G/ScreenSaathi)
- Repo · **Our verdict:** Study only
- An Android app that listens to a spoken request, reads the live screen through Android's Accessibility API, and highlights the button to tap. It works in Hindi, Tamil and English, and never taps for the user.
- **Safety:** Study only — Sending screen content and voice offshore would raise POPIA s72 for MCSA. The idea worth taking is 'point, don't act'.
- **Security scan:** Not fully scanned — 0 secrets hits. osv found no lockfiles (Gradle project), so dependencies weren't checked for vulnerabilities. The 3 hidden-character files are byte-order marks (benign).
- **Cost:** Free core, paid parts — README says the app builds and runs with no Sarvam key, falling back to a fixed-step engine with no network. Speech-to-text, the AI planner and text-to-speech need a Sarvam API key; the repo doesn't state Sarvam's prices (not confirmed).
- **Free alternative:** Its own no-key mode (deterministic StepEngine) for the guided steps; for spoken help, our toolkit uses native-speaker recordings

### [nkm90/HearMeWhenYouCanNotSeeMe](https://github.com/nkm90/HearMeWhenYouCanNotSeeMe)
- Repo · **Our verdict:** Study only
- Student Android app that recognises American Sign Language using MediaPipe hand tracking on the phone camera.
- **Safety:** Study only — Consistent with our verdict: study only. Sign language for MCSA needs SASL data and Deaf community involvement.
- **Security scan:** Not fully scanned — gitleaks 0, no hidden characters; osv could not run (Gradle, no lockfiles). Prebuilt .aar, .so, .tflite and .binarypb files were not inspected. Manifest asks only for the camera.
- **Cost:** Free — No paid service found; but with no licence it can't legally be reused.
- **Free alternative:** already free

### [owenpkent/openmouse](https://github.com/owenpkent/openmouse)
- Repo · **Our verdict:** Study only
- Android accessibility service that draws a large cursor for a mouse or trackball and clicks when the pointer rests still (dwell click).
- **Safety:** Study only — Consistent with our verdict: our PWA must work with the phone's own switch and dwell access, not replace it.
- **Security scan:** Not fully scanned — gitleaks 0, no hidden characters. osv could not run (Gradle, no lockfiles), so dependencies weren't checked. Neither manifest has uses-permission entries; it binds as an accessibility service.
- **Cost:** Free — Free.
- **Free alternative:** already free

### [pandykad/A-EYE-Mobile-Application-for-Visually-Impaired-People.](https://github.com/pandykad/A-EYE-Mobile-Application-for-Visually-Impaired-People.)
- Repo · **Our verdict:** Study only
- Flutter app for blind users that detects objects on-device with TensorFlow Lite and speaks the object name and side (left/right). The README describes OCR for price and expiry, but the OCR button opens a separate app that is not in this repo.
- **Safety:** Study only — Ideas only (on-device, speech-first); no licence means the code can't be reused. Flutter code can't go into our SvelteKit PWA.
- **Security scan:** Clean — 0 secrets, 0 suspicious patterns, 0 hidden characters at commit 7bf6fc5. No lockfile, so dependency vulnerabilities were not checked. About 68 MB of .tflite model files in assets.
- **Cost:** Free — No paid API found; the models are bundled on the device.
- **Free alternative:** already free

### [philparkus/BeAware](https://github.com/philparkus/BeAware)
- Repo · **Our verdict:** Study only
- SwiftUI iPhone assistant for Deaf and hard-of-hearing users: loud-noise alerts (torch flash plus notification), speech-to-text, and an emoji board for communicating.
- **Safety:** Study only — Native iOS code; the lesson for MCSA is visual and vibration alerts plus captions for Deaf men, built the web way.
- **Security scan:** Clean — 0 secrets, 0 suspicious patterns, 0 hidden characters at commit e5140e3. No package lockfile to check for known vulnerabilities.
- **Cost:** Free — No paid API found in the code.
- **Free alternative:** already free

### [rtgdk/VizAid](https://github.com/rtgdk/VizAid)
- Repo · **Our verdict:** Study only
- Android hackathon app for blind users that sends camera photos to Microsoft's Computer Vision and Emotion APIs and reads the description, text or detected emotions aloud.
- **Safety:** Study only — Never reuse its code or keys. It sends images offshore (POPIA s72), and emotion recognition is profiling.
- **Security scan:** Issues found — gitleaks found 0, but a manual check found three 32-character hex values in subscription-key fields (vision, emotion, face) in res/values/strings.xml (README: key "already added in the app"). Whether they still work is not confirmed. Values not copied. A prebuilt app-debug.apk (about 1.5 MB) is committed.
- **Cost:** Needs a paid service — Needs Microsoft Cognitive Services subscription keys for Computer Vision and Emotion (README); current pricing not checked.
- **Free alternative:** On-device processing instead, studied from blind-assist-app (no licence, ideas only): https://github.com/Zaid-Deploys/blind-assist-app

### [SidhaarthShree07/IKSHA](https://github.com/SidhaarthShree07/IKSHA)
- Repo · **Our verdict:** Study only
- A native Android assistant that runs Gemma 4 on the phone for chat, offline voice, camera narration for blind users and face recognition.
- **Safety:** Study only — Take the on-device and hands-free ideas only. GPL code is not copied, and face recognition conflicts with our no-profiling stance.
- **Security scan:** Clean — 0 secrets hits, no risky patterns, no hidden characters. No lockfiles, so osv could not check dependency vulnerabilities.
- **Cost:** Free — The repo says to create a free Firebase project for the optional sign-in and web search; the model downloads 2.6 to 3.7 GB on first launch.
- **Free alternative:** already free

### [Volcandrabuzz/Sign-Language-Recognition](https://github.com/Volcandrabuzz/Sign-Language-Recognition)
- Repo · **Our verdict:** Study only
- A React web app that recognises 26 ASL letters and 16 ASL words from the webcam with MediaPipe, with progress tracking and a leaderboard on Firebase.
- **Safety:** Study only — Never copy its keys or config. SASL needs its own data and Deaf community involvement; a leaderboard also clashes with our no-pressure design.
- **Security scan:** Issues found — 15 gitleaks hits: 14 are Google API keys in committed built JavaScript bundles (dist and public) and look real; the firestore.rules hit is a user ID, a false positive. osv: 3 critical, 28 high, 28 medium, 7 low groups in package-lock.json. One hidden-character file is a minified bundle with direction marks (not inspected).
- **Cost:** Needs a paid service — Built on Firebase (Google) for hosting, database and auth; pricing tiers were not checked here.
- **Free alternative:** For the backend: our own self-hosted Postgres. For SASL recognition: none found.

### [xyugen/sonavi](https://github.com/xyugen/sonavi)
- Repo · **Our verdict:** Study only
- A university capstone Android and Wear OS app: the watch listens, the phone classifies sounds with the on-device YAMNet model, and the watch vibrates to alert Deaf and hard-of-hearing users.
- **Safety:** Study only — Ideas only (vibration and visual alerts for Deaf men, on-device first). GPL code is not copied into MCSA.
- **Security scan:** Not fully scanned — 0 secrets and 0 hidden-Unicode files. OSV could not run (Gradle project, no lockfile), so known vulnerabilities were not checked. 11 pattern hits are all the word 'amplitude' in the add-sound screen (false positives).
- **Cost:** Free — No paid API or service found; the model runs on the phone and the manifests request no internet permission.
- **Free alternative:** already free

### [Zaid-Deploys/blind-assist-app](https://github.com/Zaid-Deploys/blind-assist-app)
- Repo · **Our verdict:** Study only
- An early-stage Android app that reads text aloud from the camera, fully offline, tuned for Indian conditions.
- **Safety:** Study only — Take the on-device, offline-first idea only; no code reuse without a licence.
- **Security scan:** Clean — 0 secrets hits, no risky patterns; the one hidden character is a byte-order mark at the start of README. No lockfiles, so osv could not check dependencies.
- **Cost:** Free — On-device ML Kit and Android text-to-speech; no paid API found.
- **Free alternative:** already free

## Voice, speech and language (15)

### [Boson Higgs TTS 3 (4B)](https://huggingface.co/bosonai/higgs-tts-3-4b)
- AI model · **Our verdict:** Don't use
- Text-to-speech model including isiZulu.
- **Safety:** Do not use — Non-commercial licence.
- **Security scan:** Not scanned — Model weights were not downloaded or scanned; licence read from the model card.
- **Cost:** Free — Free for research only.
- **Free alternative:** Native-speaker recordings (decided)

### [debpalash/VoiceStudio](https://github.com/debpalash/VoiceStudio)
- Repo · **Our verdict:** Consider (needs operator decision)
- An on-device AI voice studio that clones, designs, dubs, dictates, transcribes and narrates; its README claims 646 languages. Runs on desktop, servers and phones.
- **Safety:** Use with conditions — Offline studio tool only, for pre-recorded fixed messages, never in the app. Commercially cleared voices only. No cloning of a real person without written consent. Native-speaker review of every clip. Analytics off. My view: our toolkit has since chosen native-speaker recordings and found no free commercial isiZulu voice, so in practice this is closer to study-only.
- **Security scan:** Issues found — Commit 9caf241 (29 Oct 2026). 1 secrets hit is a placeholder in a docs curl example. 157 vulnerability groups (1 critical, 72 high), led by undici, torch, brace-expansion and vite, across bun.lock, uv.lock and a Cargo.lock. 43 hidden-character files, all benign types (byte-order marks, zero-width spaces, joiners, direction marks in translations). The 'ignore all previous instructions' hits are test fixtures. Its own installer is curl piped to sh.
- **Cost:** Free core, paid parts — The app is free under the AGPL. Paid: the commercial licence for closed-source use and 'Pro' features (its LICENSE-NOTICE). It can also call paid voice services such as ElevenLabs.
- **Free alternative:** Native-speaker recordings (our toolkit). If text-to-speech is needed: SADiLaR's CC BY-SA 4.0 voice data for Afrikaans, Sesotho, Setswana and isiXhosa (https://repo.sadilar.org/handle/20.500.12185/527?show=full) or UBC-NLP Simba-TTS (CC BY 4.0; e.g. https://huggingface.co/UBC-NLP/Simba-TTS-xho). No free commercial isiZulu voice was found.

### [dia-1.6b-african-2025](https://huggingface.co/pendalorian/dia-1.6b-african-2025)
- AI model · **Our verdict:** Don't use
- Text-to-speech model tagged for isiZulu.
- **Safety:** Do not use — Provenance unknown.
- **Security scan:** Not scanned — Model weights were not downloaded or scanned; licence read from the model card.
- **Cost:** Free — Free.
- **Free alternative:** Native-speaker recordings (decided)

### [DicioTeam/dicio-android](https://github.com/DicioTeam/dicio-android)
- Repo · **Our verdict:** Study only
- Free, open-source Android voice assistant that understands speech on the device (Vosk) with skills such as timer, calculator and calls.
- **Safety:** Study only — A good model of privacy-by-design voice input; study the pattern, don't copy GPL code.
- **Security scan:** Clean — 0 secrets hits. osv: 1 high, 1 low group, both in Gemfile.lock (fastlane release tooling, not the app). 11 hidden-character files are zero-width and direction marks in translation strings (benign).
- **Cost:** Free — Free. Weather (OpenWeatherMap) and translation (Lingva) skills go online; not needed for study.
- **Free alternative:** already free

### [Hugging Face models hub (and its search API)](https://huggingface.co/models)
- Database · **Our verdict:** Study only
- The largest public catalogue of AI models. We searched it for free text-to-speech voices in isiZulu, isiXhosa, Setswana, Afrikaans and Sesotho: 241 models.
- **Safety:** Use with conditions — Read the original model card before trusting a licence tag. No model touches men's data or the crisis path.
- **Security scan:** Not scanned — A catalogue, not code. Each model must be checked at its source card.
- **Cost:** Free — Browsing and downloads are free.
- **Free alternative:** already free

### [k2-fsa OmniVoice (and its many copies)](https://huggingface.co/k2-fsa/OmniVoice)
- AI model · **Our verdict:** Don't use
- Text-to-speech model for 600+ languages, including isiZulu.
- **Safety:** Do not use — Non-commercial: MCSA has a revenue model, so it is treated as commercial until the lawyer says otherwise.
- **Security scan:** Not scanned — Model weights were not downloaded or scanned; licence read from the model card.
- **Cost:** Free — Free, but not for commercial use.
- **Free alternative:** Native-speaker recordings (decided); Simba-TTS for the other four languages

### Lwazi III (voice data) (no link recorded)
- Dataset · **Our verdict:** Don't use
- South African speech resource named in our voice checks.
- **Safety:** Do not use — Non-commercial.
- **Security scan:** Not scanned — Not downloaded.
- **Cost:** Free — Free for non-commercial use.
- **Free alternative:** Native-speaker recordings (decided)

### [Meta MMS text-to-speech](https://huggingface.co/facebook/mms-tts)
- AI model · **Our verdict:** Don't use
- Massively multilingual speech models from Meta, including isiZulu.
- **Safety:** Do not use — Non-commercial licence.
- **Security scan:** Not scanned — Model weights were not downloaded or scanned; licence read from the model card.
- **Cost:** Free — Free for non-commercial use only.
- **Free alternative:** Native-speaker recordings (decided)

### [Meta SeamlessM4T v2](https://huggingface.co/facebook/seamless-m4t-v2-large)
- AI model · **Our verdict:** Don't use
- Speech and text translation model, including isiZulu.
- **Safety:** Do not use — Non-commercial, and our rules ban machine translation.
- **Security scan:** Not scanned — Model weights were not downloaded or scanned; licence read from the model card.
- **Cost:** Free — Free for non-commercial use only.
- **Free alternative:** Native-speaker translation and recordings (decided)

### [myshell-ai/openvoice](https://github.com/myshell-ai/openvoice)
- Repo · **Our verdict:** Don't use
- Voice cloning: copies the tone of a reference voice and speaks in other languages and accents.
- **Safety:** Study only — Our decision stands: fixed messages are recorded by native speakers. No voice cloning of anyone without written consent.
- **Security scan:** Issues found — Commit 74a1d14 (19 Apr 2025). 0 secrets; 7 critical, 16 high vulnerability groups.
- **Cost:** Free — Free; needs a GPU-capable machine.
- **Free alternative:** already free

### [NOESIS Qwen3 TTS](https://huggingface.co/AMAImedia/NOESIS-Qwen3-TTS-1.7B-Talker-Combo-LLM2-ASR2-BF16)
- AI model · **Our verdict:** Don't use
- Text-to-speech model tagged for Afrikaans and isiZulu.
- **Safety:** Do not use — Provenance unknown.
- **Security scan:** Not scanned — Model weights were not downloaded or scanned; licence read from the model card.
- **Cost:** Free — Free.
- **Free alternative:** Simba-TTS (for af, st, xh, tn)

### [OpenWhispr/openwhispr](https://github.com/OpenWhispr/openwhispr)
- Repo · **Our verdict:** Study only
- Desktop voice dictation and meeting transcription with offline Whisper or cloud models.
- **Safety:** Use with conditions — Fine on the operator's laptop for dictating docs in offline mode; never for men's or session audio.
- **Security scan:** Issues found — Commit b9e9ebe (29 Oct 2026). 12 secrets hits are API-doc examples and test values; 21 hidden-character files are emoji and a hidden-character filter; 7 high vulnerability groups.
- **Cost:** Free core, paid parts — Free app; cloud models and cloud features need accounts.
- **Free alternative:** Its own offline mode (whisper.cpp)

### [sannabotdev/sannabotapp](https://github.com/sannabotdev/sannabotapp)
- Repo · **Our verdict:** Study only
- A voice-first Android assistant (React Native plus Kotlin) that uses an LLM agent and Android Accessibility to read email and messages and operate other apps hands-free.
- **Safety:** Study only — It reads emails, WhatsApp messages and notifications and sends them to cloud LLMs. Our Batch 2 doc flags that offshore transfer as a POPIA s72 problem. Study the hands-free ideas only.
- **Security scan:** Issues found — 0 secrets hits; 0 hidden-character files. osv found 4 critical, 99 high, 64 medium and 12 low groups across both lockfiles (pnpm-lock and package-lock, whole toolchain), not just what ships. The 4 pattern hits are its OpenAI and Anthropic API URLs.
- **Cost:** Needs a paid service — The README names OpenAI or Claude as the model and says "Full setup may require multiple API keys and service credentials." The code calls api.openai.com and api.anthropic.com. Prices aren't stated in the repo.
- **Free alternative:** Dicio (https://github.com/DicioTeam/dicio-android): an on-device voice assistant (GPL-3.0, from its LICENSE file), already named in our Batch 2 hands-free study list.

### [Sunbird Orpheus-3B multilingual TTS](https://huggingface.co/Sunbird/orpheus-3b-tts-multilingual)
- AI model · **Our verdict:** Consider (needs operator decision)
- Text-to-speech model covering af, st, tn and xh, built on Orpheus (Llama-based).
- **Safety:** Use with conditions — Second candidate after Simba-TTS; same checks apply.
- **Security scan:** Not scanned — Model weights were not downloaded or scanned; licence read from the model card.
- **Cost:** Free — Free; needs a GPU-class server to run well.
- **Free alternative:** already free

### [UBC-NLP Simba-TTS (afr, sot, xho, tsn)](https://huggingface.co/UBC-NLP/Simba-TTS-xho)
- AI model · **Our verdict:** Consider (needs operator decision)
- Text-to-speech models for Afrikaans, Sesotho, isiXhosa and Setswana (one model per language; also Simba-TTS-afr, -sot, -tsn).
- **Safety:** Use with conditions — Best free candidate for those four languages, after a training-data licence check and native-speaker review. Fixed messages are still recorded by native speakers (decided).
- **Security scan:** Not scanned — Model weights were not downloaded or scanned; licence read from the model card.
- **Cost:** Free — Free to download; would need our own server to run.
- **Free alternative:** already free

## Code improvement and agent methods (12)

### [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills)
- Repo · **Our verdict:** Study only
- A set of 25 engineering skills and 9 slash commands (spec, plan, build, test, review, ship and others) that make an AI coding agent follow senior-engineer workflows such as test-driven development and code review.
- **Safety:** Use with conditions — Nothing malicious found. Skill files are instructions to an agent, so read each one before loading it. Its session-start hook is not wired by the plugin by default, according to the hook's own comments. Batch 2 listed it under 'use now'; the later toolkit narrowed it to reference only, and that is the verdict kept here.
- **Security scan:** Clean — Full scan at commit eb07f19 (28 Oct 2026): 0 secrets hits, 0 hidden-character files. No lockfiles, so there were no dependencies to check for vulnerabilities. The 29 pattern hits are documentation and test scripts (for example OpenTelemetry examples and child_process calls in its own validators).
- **Cost:** Free — No licence fee. The optional /webperf field-metrics step needs a Google CrUX API key; whether that costs money is not confirmed.
- **Free alternative:** already free

### [affaan-m/everything-claude-code](https://github.com/affaan-m/everything-claude-code)
- Repo · **Our verdict:** Don't use
- A large 'agent harness operating system': agents, skills, rules, hooks, MCP configs and installers for Claude Code and other coding agents. The README now calls the repo affaan-m/ECC; whether it was renamed is not confirmed.
- **Safety:** Study only — No malicious code found. The risk is surface area: many hooks run on every tool call and prompt, plus memory-persistence hooks, which adds context noise. Note: MCSA's CLAUDE.md §11 still allows limited use if ECC is already installed (hooks minimal/off, no rules layer), which conflicts with the 'Don't use' verdict; the operator should settle it.
- **Security scan:** Issues found — Full scan at commit 25278e7 (26 Oct 2026). The 18 gitleaks hits are test fixtures, docs examples and secret-detection test scenarios; one, in scripts/operator-readiness-dashboard.js, flags a UUID next to a task title (it looks like an ID, not a key; not confirmed). osv: 4 high (all markdown-it 14.3.1, pulled in by its markdownlint dev tool), 3 medium, 5 low and 4 unscored groups (including rustls and tokio in its Rust ecc2 crate). These counts cover its own toolchain, not anything MCSA would ship. 0 hidden-character files.
- **Cost:** Free core, paid parts — The repo says the open-source part is MIT and free; 'ECC Pro' (a hosted GitHub App for private repos) is 'from $19/seat/mo'. Its optional Itô compute bridge ('ecc ito find') sends a live, authenticated quote request to the sponsor's service. Many skills reference paid APIs (keyword sweep).
- **Free alternative:** The README's own free /skill-create command does the local git-history analysis the paid GitHub App extends; MCSA needs neither.

### [anomalyco/opencode (opencode.ai)](https://github.com/anomalyco/opencode)
- Repo · **Our verdict:** Study only
- An open-source AI coding agent (terminal, desktop app, IDE) that works with many model providers.
- **Safety:** Study only — Never use its free models with MCSA code or data; turn session sharing off if ever used.
- **Security scan:** Issues found — Commit e98d01d (31 Oct 2026). 326 secrets hits are test fixtures and translation strings; 115 hidden-character files are zero-width characters in translations. No lockfile osv could read. Desktop app sends errors to Sentry only if a DSN is set at build.
- **Cost:** Free core, paid parts — Free app; paid providers or Zen/Go subscriptions cost money (prices not on the page).
- **Free alternative:** Claude Code (already in use)

### [dietrichgebert/ponytail](https://github.com/dietrichgebert/ponytail)
- Repo · **Our verdict:** Adopted
- Skills and hooks that make a coding agent write the smallest complete change. Six skills: ponytail, review, audit, debt, gain and help. An optional 'band' shows each task's cost, tokens and test status.
- **Safety:** Use with conditions — Copy the skill files only and keep hooks and the band off. CLAUDE.md and the harness win where they differ: test-first crisis work, §12 for dependencies, and limits stated first.
- **Security scan:** Clean — Commit 96608e0 (29 Oct 2026). 0 secrets hits, no lockfiles, no hidden characters. The 50 pattern lines are benchmark configs, local hook scripts and tests. The one outbound call is a webhook that only runs if a URL is set (empty by default).
- **Cost:** Free — Free. Only the optional benchmark tools call paid AI APIs with your own key.
- **Free alternative:** already free

### [eyaltoledano/claude-task-master](https://github.com/eyaltoledano/claude-task-master)
- Repo · **Our verdict:** Don't use
- Task management for AI coding agents: turns a spec into tasks with dependencies and tracks them.
- **Safety:** Study only — Overlaps our plan, ledger and superpowers' writing-plans skill.
- **Security scan:** Issues found — Commit c0c98d3 (23 Apr 2026). 0 secrets. 1,433 pattern lines (provider code).
- **Cost:** Needs a paid service — AI API keys per call (or the Claude Code provider).
- **Free alternative:** superpowers writing-plans (already adopted)

### [fredericvilcot/clean-claude](https://github.com/fredericvilcot/clean-claude)
- Repo · **Our verdict:** Don't use
- Turns Claude Code into a team of "Software Craft" agents for React front ends, with hooks that enforce its rules.
- **Safety:** Do not use — Its hooks would block our agents on a SvelteKit repo and compete with the harness and CLAUDE.md.
- **Security scan:** Clean — Commit bfab891 (11 Feb 2026). 0 secrets, no lockfile to scan, 1 pattern line (the curl | bash install).
- **Cost:** Free — Free; uses your own agent tokens.
- **Free alternative:** already free

### [google/elephant-goldfish-model](https://github.com/google/elephant-goldfish-model)
- Repo · **Our verdict:** Consider (needs operator decision)
- Plugin for drafting design specs: a deep-context "elephant" agent writes the spec, and zero-context "goldfish" reviewers stress-test it before any code.
- **Safety:** Use with conditions — Read the skill files before loading; plans still bound by CLAUDE.md and LOCKED rules. Good fit for designs that hit our ceiling (e.g. the AI second opinion).
- **Security scan:** Clean — Commit 403d888 (30 Oct 2026). 0 secrets, 0 vulnerability groups, no hidden characters. One workflow uses pull_request_target (repo CI only, not shipped).
- **Cost:** Free — Free; uses your own agent tokens.
- **Free alternative:** already free

### [logic-extract (mcpmarket listing of jschulte/claude-plugins)](https://mcpmarket.com/tools/skills/logic-extract)
- Website · **Our verdict:** Don't use
- Listing says: traces business logic across several repositories from an entry point and writes technology-agnostic specs (BMAD format, Mermaid sequence diagrams).
- **Safety:** Do not use — Unverifiable provenance: we would be loading skill instructions we cannot see at source.
- **Security scan:** Not scanned — The skill itself could not be scanned (not in the repo). The current repo: MIT, 0 real secrets (1 gitleaks hit is a fake AWS key in a test fixture), no lockfiles, 2 benign subprocess lines, no hidden characters.
- **Cost:** Free — Free listing; uses your own agent tokens.
- **Free alternative:** archify (study) or Claude Code reading the repo directly with repomix (adopted)

### [obra/superpowers](https://github.com/obra/superpowers)
- Repo · **Our verdict:** Adopted
- Skill set and methodology for coding agents: brainstorm a spec, write a plan, then build with red/green test-first development and reviews.
- **Safety:** Use with conditions — Adopted in our toolkit for its test-first skill. Conditions: the harness and CLAUDE.md stay in charge; set the telemetry opt-out; take the TDD skill rather than letting the hook auto-load everything.
- **Security scan:** Clean — gitleaks 1 hit: 'clientKey' in tests/brainstorm-server/ws-protocol.test.js, the standard WebSocket sample nonce. osv 0 groups. Telemetry opt-out via SUPERPOWERS_DISABLE_TELEMETRY; it also honours Claude Code's DISABLE_TELEMETRY and CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC.
- **Cost:** Free — Free; the README offers optional commercial support by email.
- **Free alternative:** already free

### [Q00/ouroboros](https://github.com/Q00/ouroboros)
- Repo · **Our verdict:** Don't use
- An 'Agent OS' for replayable AI coding workflows. It interviews you, runs a coding agent in a loop, and evaluates the result; it works with Claude Code, Codex CLI, OpenCode and other agents.
- **Safety:** Do not use — Default-on telemetry and hooks on every prompt would send anonymous usage events from MCSA work sessions out unless switched off (TELEMETRY.md says no code or prompts are sent). It adds a second method that would clash with the operator's harness and the superpowers skill.
- **Security scan:** Issues found — osv found 3 critical, 43 high, 42 medium and 9 low vulnerability groups, all in uv.lock (the Python toolchain, not only shipped code). 71 secrets hits: 70 sit in tests (fixtures); 1 is an embedded PostHog key in src/ouroboros/telemetry.py, which the code comment calls public and write-only. That is on purpose, and it sends usage events out.
- **Cost:** Free core, paid parts — The tool is free. It drives AI coding agents, which need their own paid plans or API keys; the README lists many agent runtimes.
- **Free alternative:** superpowers (https://github.com/obra/superpowers), the test-first method already in our toolkit, with the operator's harness

### [tt-a1i/archify](https://github.com/tt-a1i/archify)
- Repo · **Our verdict:** Consider (needs operator decision)
- An agent skill that turns a description or a repository into a self-contained interactive HTML diagram or one-page explainer, with validation and optional source links pinned to a commit.
- **Safety:** Use with conditions — Dev-side tool for diagrams only, nothing in the app. Set ARCHIFY_UPDATE_CHECK_DISABLED=1, install by reading files rather than npx, and treat its SKILL.md as data. Installing is a §12 operator decision.
- **Security scan:** Issues found — Our 27 Oct re-scan (commit 81c6be8): 1 gitleaks hit, a false positive (a public IndexNow key in website/scripts/indexnow.mjs:7). Lockfiles hold 6 high vulnerability groups, all in website/package-lock.json (vite, sharp, undici, zod and others). No malicious-looking code. Hidden-character and injection-phrase hits are test strings.
- **Cost:** Free — The README says Archify is free and open source; paid plans on third-party services (including a sponsor listed in the README) are not Archify's.
- **Free alternative:** already free

### [wondelai/skills](https://github.com/wondelai/skills)
- Repo · **Our verdict:** Don't use
- The README says 65 agent skills: 51 frameworks summarised from business, UX and coding books (Clean Code, DDIA, Refactoring UI and others) plus 14 'metaskills' that guide multi-step journeys.
- **Safety:** Study only — Safe to read, but don't load it into the build agent. It would compete with the harness and CLAUDE.md, and some skills push engagement tactics MCSA has banned.
- **Security scan:** Clean — The 3 secrets hits are one sample Sec-WebSocket-Key header in a networking reference, copied in 3 places: a false positive. No lockfiles to scan. Pattern hits are example Stripe env-var names and a curl | sh line quoted inside an audit checklist. No hidden characters.
- **Cost:** Free — No paid service found in our scan.
- **Free alternative:** already free

## AI models, triage and mental-health screening (11)

### [CAS-SIAT-XinHai/CPsyCoun](https://github.com/CAS-SIAT-XinHai/CPsyCoun)
- Repo · **Our verdict:** Don't use
- Research framework that rebuilds and evaluates multi-turn Chinese psychological-counselling dialogues for training language models (ACL 2024 Findings, the repo says).
- **Safety:** Do not use — AI counselling dialogue conflicts with MCSA's human-gated crisis path. Keep away from men's data.
- **Security scan:** Clean — 0 secrets hits; osv found no lockfiles, so no vulnerability scan was possible; no hidden characters. The 2 pattern hits are an evaluation notebook reading an OpenAI key from the environment.
- **Cost:** Free core, paid parts — Code and released data are free; the evaluation notebook calls the OpenAI API (paid key).
- **Free alternative:** none found

### [CubeStar1/triage-flow](https://github.com/CubeStar1/triage-flow)
- Repo · **Our verdict:** Don't use
- AI medical triage web app: skin-image classifier plus Gemini agents that score symptom severity 1 to 5, with voice and avatar video assistants.
- **Safety:** Do not use — AI severity scoring on symptoms is exactly what MCSA's help path must not do; it stays fixed rules and human-gated.
- **Security scan:** Not fully scanned — 0 secrets hits (keys are env placeholders). osv read 829 packages from the frontend lockfile but its result file is empty, so vulnerability status is not confirmed.
- **Cost:** Needs a paid service — README requires Gemini API, OpenAI API, Heygen, Resend and Supabase accounts; pricing of each not checked.
- **Free alternative:** none found (MCSA's fixed-rule, human-gated help path replaces the need)

### [emanuele-tarchi-it/medical-triage-system](https://github.com/emanuele-tarchi-it/medical-triage-system)
- Repo · **Our verdict:** Study only
- A rule-based emergency-department triage tool in Python (Shock Index, GCS, with a human override). It is now mainly a governance case study mapped to the EU AI Act, EU medical-device rules (MDR) and ISO 27001.
- **Safety:** Study only — Read for ideas on documenting clinical-decision software only. Don't copy the code (GPL) and keep it away from the crisis path.
- **Security scan:** Clean — Commit 781ecf3 (28 Jul 2026). 0 secrets hits, no lockfiles, no pattern hits, no hidden characters.
- **Cost:** Free — No paid service found.
- **Free alternative:** already free

### [Goddard 2012, automation bias thesis](https://openaccess.city.ac.uk/id/eprint/3005/)
- Source used to check · **Our verdict:** Study only
- Advice helped overall (net +8%) but switched 5.2% of right answers to wrong; basis for "decide first, then see".
- **Safety:** Safe to use — Used as evidence only.
- **Security scan:** Not scanned — A reference, not code.
- **Cost:** Free — Free to read.
- **Free alternative:** already free

### [innershell/wp-triage-algorithm-plugin](https://github.com/innershell/wp-triage-algorithm-plugin)
- Repo · **Our verdict:** Don't use
- WordPress plugin that runs branching patient questionnaires with points scoring and writes a SOAP note for clinicians (rule-based, not AI).
- **Safety:** Do not use — Unmaintained since 2019 and built to hold patient health data in WordPress. The verdict 'No' stands; only the licence entry in our toolkit needs correcting.
- **Security scan:** Clean — Commit a248afd: 0 secrets, no lockfiles, 0 pattern hits, 0 hidden characters. Not code-audited; a spot check of controllers/quizzes.php found SQL built with intval() or prepare().
- **Cost:** Free — No licence fee; would need WordPress hosting.
- **Free alternative:** already free

### [McBain et al. 2025, Psychiatric Services](https://www.rand.org/pubs/external_publications/EP71040.html)
- Source used to check · **Our verdict:** Study only
- Chatbots didn't distinguish intermediate suicide-risk levels; basis for keeping AI off risk judgements.
- **Safety:** Safe to use — Used as evidence only.
- **Security scan:** Not scanned — A reference, not code.
- **Cost:** Free — Free to read.
- **Free alternative:** already free

### [NandhaKishorM/laya](https://github.com/NandhaKishorM/laya)
- Repo · **Our verdict:** Consider (needs operator decision)
- A multilingual 'decision engine' that makes typed choices (pick a label, yes or no) over 100+ languages in one forward pass, without generating text.
- **Safety:** Use with conditions — Roadmap use only (moderators' reports queue, directory sorting). For crisis use it is a written proposal only: it may only add a post to the human queue, never remove or delay one, and the lock stays until the operator and a clinician sign off.
- **Security scan:** Issues found — 0 secrets; 1 medium, 3 low and 202 unscored groups (198 are Go standard library entries from the laya-go module). No malicious-looking code; hidden-Unicode hits are Indic script joiners in test data. Our 27 Oct scan notes a third-party mirror (aaroncool9/laya) that must never be used.
- **Cost:** Free — Free software and weights; a self-hosted server costs money (our Running Costs doc lists $8.71 to $16.51 a month).
- **Free alternative:** already free

### [Rescueaii/rakshai](https://github.com/Rescueaii/rakshai)
- Repo · **Our verdict:** Don't use
- A disaster-zone emergency chat where an LLM assigns priority levels (P1 to P4) and safety guidance, with a responder dashboard.
- **Safety:** Do not use — AI triage breaks the crisis-path no-AI lock, and the repo exposes credentials.
- **Security scan:** Issues found — 6 gitleaks JWT hits: two committed .env files and four backend debug scripts with a hard-coded Supabase key (values not reproduced; key role not checked). osv on package-lock.json: 3 critical, 53 high, 56 medium, 5 low groups. 66 of 68 hidden-character files and 214 of 226 pattern lines are in the committed venv.
- **Cost:** Needs a paid service — Its Supabase functions call OpenAI (gpt-4o-mini, Whisper) or the Lovable AI gateway and need one of those keys; it also uses Supabase. Prices not checked.
- **Free alternative:** For the pattern only: a fixed-rule emergency gate before any AI, as in xiapuyang/ClarityMed (MIT, study only in our toolkit): https://github.com/xiapuyang/ClarityMed

### [SAHPRA MD08-2025/2026: AI/ML medical devices](https://www.sahpra.org.za/?p=18572)
- Source used to check · **Our verdict:** Study only
- Software that drives or influences clinical decisions will likely be Class C or D.
- **Safety:** Safe to use — Used as evidence only.
- **Security scan:** Not scanned — A reference, not code.
- **Cost:** Free — Free to read.
- **Free alternative:** already free

### [SteveKGYang/MentalLLaMA](https://github.com/SteveKGYang/MentalLLaMA)
- Repo · **Our verdict:** Don't use
- Language models and a benchmark (IMHI) that analyse social-media posts for mental-health signals and write explanations.
- **Safety:** Do not use — Breaks the crisis-path no-AI lock. Its training data is mostly Reddit posts, not South African men.
- **Security scan:** Clean — 0 secrets hits, no risky patterns. 11 hidden-character files are Reddit-derived CSV data (direction marks, zero-width spaces and joiners, byte-order marks), consistent with copied post text. No lockfiles, so osv could not check dependencies.
- **Cost:** Free core, paid parts — Code and models are free to download but need GPU compute; its GPTScore option asks for an API key for a GPT-based model.
- **Free alternative:** The local scorers the repo itself supports: BARTScore (neulab/BARTScore, named in the README; licence not checked; needs a checkpoint download) or the bert_score, bleu and rouge options in src/score.py: https://github.com/neulab/BARTScore

### [xiapuyang/ClarityMed](https://github.com/xiapuyang/ClarityMed)
- Repo · **Our verdict:** Study only
- A Python, local-first medical AI assistant that runs an emergency-triage gate before any AI answer, scrubs patient data before cloud calls, and adds symptom, imaging and document search models.
- **Safety:** Study only — Its pattern (a fixed check before any AI) supports MCSA's existing human-gated help path. Our toolkit calls it a fixed-rule gate, but the README says a local LLM extracts signs first, so only the rules part fits MCSA's no-AI crisis lock. README: research project, not a medical device.
- **Security scan:** Issues found — 0 secrets; 0 hidden-Unicode files. OSV: 20 critical, 151 high, 95 medium, 16 low, 4 unscored groups (233 of 286 from uv.lock, rest from the admin UI). Training and model-server code uses torch.load (some with weights_only=False) and joblib.load, unsafe with untrusted weights. Tracing defaults to a local Phoenix (localhost:6006).
- **Cost:** Free core, paid parts — README says local-only inference (MLX or Ollama) needs no API keys; the cloud providers it supports (OpenAI, Anthropic, DeepSeek and others) are paid per call.
- **Free alternative:** Its own local-model mode (MLX, Ollama, llama.cpp, LM Studio), per its README.

## Mobile native frameworks (11)

### [android/architecture-samples](https://github.com/android/architecture-samples)
- Repo · **Our verdict:** Study only
- Google's sample to-do app showing recommended Android architecture: Jetpack Compose UI, ViewModels, a repository with local and fake remote data, product flavours, and unit, integration and end-to-end tests.
- **Safety:** Study only — Nothing to run. The mock/prod split is an idea we could mirror with fake data in our test environment.
- **Security scan:** Not fully scanned — Top-level check only (licence and README) at commit ee66e15 (17 Jul 2025). No secrets, vulnerability or hidden-character scan was run.
- **Cost:** Free — No licence fee.
- **Free alternative:** already free

### [android/platform_development](https://github.com/android/platform_development)
- Repo · **Our verdict:** Study only
- Appears to be a copy of Android's platform 'development' source tree: samples, developer tools, debug apps, and the 'monkey' random-input test tool (cmds/monkey). Whether it's an official mirror is not confirmed.
- **Safety:** Study only — The Monkey idea is already in our toolkit as a random 'monkey' Playwright run in the browser. Nothing needs to come from this tree.
- **Security scan:** Not fully scanned — Top-level check only (METADATA and file list) at commit 88f7870 (26 Mar 2025). No secrets, vulnerability or hidden-character scan was run.
- **Cost:** Free — No licence fee.
- **Free alternative:** already free

### [android10/Android-CleanArchitecture-Kotlin](https://github.com/android10/Android-CleanArchitecture-Kotlin)
- Repo · **Our verdict:** Study only
- A sample Android app in Kotlin showing 'Clean Architecture': separate layers for UI, business rules and data so each can be tested alone.
- **Safety:** Study only — Nothing to run. The layering idea can inform our SvelteKit structure, but it doesn't add anything our build rules require.
- **Security scan:** Not fully scanned — Top-level check only (README and file list) at commit e11746a (16 Apr 2025). No secrets, vulnerability or hidden-character scan was run.
- **Cost:** Free — No licence fee and no paid service mentioned.
- **Free alternative:** already free

### [expo/expo](https://github.com/expo/expo)
- Repo · **Our verdict:** Don't use
- An open-source framework and SDK for building React Native apps for Android, iOS and the web, linked to Expo's hosted build and release services (EAS).
- **Safety:** Do not use — Batch 2 lists it under 'Don't use' because it would mean a rewrite away from the PWA. Nothing unsafe was found; the reason is fit.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, file list at commit d379a9b). No secrets or vulnerability scan was run.
- **Cost:** Free core, paid parts — The README calls EAS 'a platform of hosted services' integrated with the open-source tools. EAS prices were not checked.
- **Free alternative:** not confirmed in the repo files read. MCSA does not need it: the SvelteKit PWA installs from the browser with no native build.

### [facebook/react-native](https://github.com/facebook/react-native)
- Repo · **Our verdict:** Study only
- A framework for building native Android and iOS apps with React; JavaScript code drives native UI.
- **Safety:** Study only — Nothing unsafe was found; the reason is fit. Our toolkit calls native frameworks 'a rewrite away from the PWA'.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, file list at commit 60e7809). No secrets or vulnerability scan was run.
- **Cost:** Free — No cost found in the README.
- **Free alternative:** already free

### [fastlane/fastlane](https://github.com/fastlane/fastlane)
- Repo · **Our verdict:** Study only
- A tool for iOS and Android developers that automates screenshots, provisioning profiles and app releases (README).
- **Safety:** Study only — Dev-time only. The idea that carries over is automating releases and checks in CI.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, file list at commit 7732e1d). No secrets or vulnerability scan was run. Whether it collects usage data was not checked.
- **Cost:** Free — No cost found in the README.
- **Free alternative:** already free

### [flutter/flutter](https://github.com/flutter/flutter)
- Repo · **Our verdict:** Study only
- Google's SDK for building mobile, web and desktop apps from one codebase in Dart.
- **Safety:** Study only — Nothing unsafe was found; the reason is fit. Its downloads from Google servers would matter only if we adopted it.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, file list at commit 9d80afc). No secrets or vulnerability scan was run.
- **Cost:** Free — No licence fee.
- **Free alternative:** already free

### [jondot/awesome-react-native](https://github.com/jondot/awesome-react-native)
- Repo · **Our verdict:** Study only
- Curated link list of React Native libraries, tools, starters, open-source apps and learning resources.
- **Safety:** Study only — Reading only. Any linked tool would need its own scan and §12.3 approval.
- **Security scan:** Not fully scanned — Batch 2 checked top-level files only (commit 6733606, 26 Aug 2026). It's a Markdown list with images; no code to scan.
- **Cost:** Free — Free to read; some linked services may be paid (not checked).
- **Free alternative:** already free

### [pointfreeco/swift-composable-architecture](https://github.com/pointfreeco/swift-composable-architecture)
- Repo · **Our verdict:** Don't use
- Swift library for building Apple-platform apps around state management, composition, side effects and testing.
- **Safety:** Study only — Toolkit lists it under native frameworks, "a rewrite away from the PWA". Its idea of testing every state change exhaustively is worth reading for our crisis-path tests.
- **Security scan:** Not fully scanned — Licence and README check only (top-level files, commit bb175b5); no secrets, vulnerability or pattern scan was run. A Package.resolved lockfile exists but was not scanned.
- **Cost:** Free — The library is free (MIT). The README links Point-Free's video series; its price was not checked.
- **Free alternative:** already free

### [Redth/Resizetizer](https://github.com/Redth/Resizetizer)
- Repo · **Our verdict:** Don't use
- A NuGet/MSBuild tool for Xamarin apps that resizes SVG or PNG source images into every size each platform needs during the build.
- **Safety:** Do not use — Deprecated and unmaintained. Its 'external command' feature runs whatever the config names during the build.
- **Security scan:** Not fully scanned — Only the licence and README were checked (top-level clone); no secrets or vulnerability scan was run.
- **Cost:** Free — No cost found.
- **Free alternative:** already free

### [uber/RIBs](https://github.com/uber/RIBs)
- Repo · **Our verdict:** Don't use
- Uber's mobile architecture framework (Router, Interactor, Builder), in which business logic, not the view tree, drives the app. This repo is now Android only; iOS moved to a separate repo.
- **Safety:** Study only — Nothing unsafe seen in the top-level files. Adopting it would mean rewriting the app away from the PWA. Its idea of keeping logic separate from the view is worth reading, nothing more.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, build files); no secrets or vulnerability scan was run.
- **Cost:** Free — No paid service seen in the README.
- **Free alternative:** already free

## UI design (11)

### [bergside/awesome-design-skills](https://github.com/bergside/awesome-design-skills)
- Repo · **Our verdict:** Study only
- A registry of 67 design-system skill folders (each a SKILL.md for agents and a DESIGN.md for humans) that coding agents can follow.
- **Safety:** Safe to use — Read only, to inform the redesign brief; copy text by hand rather than running the npx installer.
- **Security scan:** Clean — 0 secrets; markdown plus one index.json; no pattern hits, no hidden Unicode or prompt-injection phrases (27 Oct scan).
- **Cost:** Free — Free files; nothing paid found in the repo.
- **Free alternative:** already free

### [GitHub topic: claude-design](https://github.com/topics/claude-design)
- Topic list · **Our verdict:** Study only
- A list of 122 repos about Claude-made design. The top 5 by stars were scanned (open-design, open-codesign, baoyu-design, awesome-claude-design, awesome-design-skills); they are in the repo list.
- **Safety:** Study only — Each repo needs its own scan before use.
- **Security scan:** Not scanned — A list page, not code.
- **Cost:** Free — Free.
- **Free alternative:** already free

### [GitHub topic: ui-skills](https://github.com/topics/ui-skills)
- Topic list · **Our verdict:** Study only
- A list of repos tagged ui-skills. The named repo ibelick/ui-skills was scanned and adopted for design checks; others on the page were not scanned.
- **Safety:** Study only — Each repo needs its own scan before use.
- **Security scan:** Not scanned — A list page, not code.
- **Cost:** Free — Free.
- **Free alternative:** already free

### [ibelick/ui-skills](https://github.com/ibelick/ui-skills)
- Repo · **Our verdict:** Adopted
- Agent skill files for design engineering (baseline-ui, fixing-accessibility, fixing-motion-performance, improve-ui and others), plus the ui-skills.com website, CLI and MCP registry.
- **Safety:** Use with conditions — Copy only the skill .md folders at a pinned commit; don't run the CLI, MCP or website. Skip the React/Tailwind rules and keep our spacing system and Simplicity Standard in charge. Our toolkit's 'scanned clean' holds for the skill files, not the site toolchain.
- **Security scan:** Issues found — Commit 59193a7: 0 secrets, 0 hidden characters. 21 vulnerability groups (6 high, 11 medium, 4 low) in the website's package-lock (undici, vite, fast-uri, astro, zod, postcss-selector-parser), not in the skill files. Pattern hits are Astro, Better Auth and OpenTelemetry telemetry packages, design-doc text, and child_process calls in scripts and tests.
- **Cost:** Free — No licence fee; nothing paid found in the repo.
- **Free alternative:** already free

### [JimLiu/baoyu-design](https://github.com/JimLiu/baoyu-design)
- Repo · **Our verdict:** Don't use
- An agent skill that repackages Anthropic's Claude Design so a local coding agent can produce HTML mockups, prototypes, decks and design systems.
- **Safety:** Do not use — CDN script loading breaks MCSA's no-external-scripts and offline rules. Provenance of the upstream prompt it copies is a further unknown.
- **Security scan:** Issues found — 0 secrets; 2 medium vulnerability groups. Pattern hits (new Function in its preview builder, child_process for video encoding, a byte-order mark) look benign; no malicious-looking code found (27 Oct scan).
- **Cost:** Free — Free skill files; it runs on whatever agent you already use.
- **Free alternative:** already free

### [nateherkai/scroll-craft](https://github.com/nateherkai/scroll-craft)
- Repo · **Our verdict:** Not assessed
- Agent skill and Claude Code plugin for building scroll-driven, animated marketing websites, with a headless-browser check of the result.
- **Safety:** Study only — Our docs give it no individual verdict; the toolkit picked impeccable and ui-skills for design. Reading .env breaks our never-read-.env rule, so don't run its scripts in the MCSA workspace. Its contrast and typography rules are worth studying.
- **Security scan:** Clean — gitleaks 0, no hidden characters, no lockfiles for osv. Scripts use child_process (local tools). doctor.mjs opens nearby .env files only to test whether KIE_AI_API_KEY is set.
- **Cost:** Free core, paid parts — The repo says building from your own photos and footage needs no key and no spend; generated assets need a KIE AI key, and 'Generated video is not free' (price not stated).
- **Free alternative:** The repo's own no-key route: build from your own photos and footage.

### [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
- Repo · **Our verdict:** Not assessed
- Agent skill with a local searchable database of UI styles, colours, fonts and UX rules, plus a design-system generator, for many stacks including Svelte.
- **Safety:** Study only — Our docs list 'UI and design skills' as free but chose impeccable and ui-skills for design; this one isn't named. Don't run its generator scripts in the MCSA workspace (they read .env and call cloud AI).
- **Security scan:** Clean — gitleaks 0, no hidden characters. osv 46 groups (3 critical, 21 high) all in gallery/package-lock.json, a Next.js showcase site not in the CLI's published files. The design generator scripts load keys from .env files in the skill folder and ~/.claude into the environment.
- **Cost:** Free core, paid parts — Core skill is free; optional design scripts need your own Gemini key (or Atlas Cloud or MuAPI for logos); cost not stated in the repo.
- **Free alternative:** Use the core local search only and skip the cloud generators.

### [nexu-io/open-design](https://github.com/nexu-io/open-design)
- Repo · **Our verdict:** Don't use
- A desktop and web 'AI design agent workspace' that turns prompts, skills and DESIGN.md files into designs, with a local daemon, MCP server and paid cloud plans.
- **Safety:** Do not use — Telemetry to PostHog and Langfuse conflicts with our no-third-party-calls rule. PRIVACY.md says forks and dev builds without telemetry credentials send neither class, but the install hooks and attack surface still outweigh the gain.
- **Security scan:** Issues found — 115 gitleaks hits, all false positives (test strings, a public OAuth client ID, a public invite link). OSV: 6 critical, 90 high, 81 medium, 19 low groups (incl. next 16.2.6) across the whole toolchain. Ships 7-Zip Windows binaries.
- **Cost:** Free core, paid parts — Free open-source app; paid OpenDesign Go/Cloud plans (README says $8 for the first month) and paid model API keys for BYOK.
- **Free alternative:** impeccable (https://github.com/pbakaus/impeccable) and ui-skills (https://github.com/ibelick/ui-skills), our adopted free design tools.

### [OpenCoworkAI/open-codesign](https://github.com/OpenCoworkAI/open-codesign)
- Repo · **Our verdict:** Don't use
- An Electron desktop app that turns prompts into designs and prototypes using any AI model you bring (Claude, GPT, Gemini, local Ollama).
- **Safety:** Do not use — Our 27 Oct scan and toolkit list PostHog telemetry; a re-check at commit 4cf3393 found PostHog only as a brand design template, so analytics code is not confirmed. The Don't-install verdict still holds on attack surface and vulnerabilities for little gain.
- **Security scan:** Issues found — 0 secrets; 1 critical (tar 7.5.13), 35 high, 38 medium, 12 low vulnerability groups across the whole toolchain; no malicious-looking code found. Uses pull_request_target in two CI workflows.
- **Cost:** Free core, paid parts — README: free app, provider or subscription cost only; it needs a paid model API key or ChatGPT subscription unless you run a local Ollama model.
- **Free alternative:** Its own local Ollama mode; or our adopted design tool impeccable (https://github.com/pbakaus/impeccable).

### [pbakaus/impeccable](https://github.com/pbakaus/impeccable)
- Repo · **Our verdict:** Adopted
- A design skill for AI coding agents: 24 commands (audit, critique, layout, polish and more) plus 62 deterministic detector rules that flag AI-template design tells, run by a CLI or browser extension with no LLM and no API key (the README says).
- **Safety:** Use with conditions — Laptop design tool only, never in the app or near /help or the crisis path. Turn telemetry off (IMPECCABLE_NO_TELEMETRY=1 or "telemetry": false in .impeccable/config.json) and install without hooks. Its skill text is data, not instructions. The Build Toolkit calls it 'scanned clean' but missed the telemetry, so the operator should re-confirm under §12.3.
- **Security scan:** Issues found — Our 27 Oct scan (commit d34c87e): 0 secrets and no malicious-looking code. Lockfiles hold 23 high and 2 critical vulnerability groups across the dev toolchain (e.g. Rust zip 2.4.2, proxy-addr), not code MCSA would ship. Hidden-character and injection-phrase hits are harmless test strings. The scan doc does not mention the README's default-on telemetry.
- **Cost:** Free — The README says it is Apache 2.0 and mentions no paid tier; nothing beyond the README is confirmed.
- **Free alternative:** already free

### [VoltAgent/awesome-claude-design](https://github.com/VoltAgent/awesome-claude-design)
- Repo · **Our verdict:** Study only
- A README list linking to 68 ready-made DESIGN.md files (brand-inspired design systems) to feed into Claude Design.
- **Safety:** Safe to use — Reading only, to inform the redesign brief; linked files are data, never instructions.
- **Security scan:** Clean — 0 secrets; only README and LICENSE, so no packages to scan; the only pattern hit is a 'PostHog' brand entry in the list.
- **Cost:** Free — Free to read. Whether the Claude Design product it targets needs a paid plan is not confirmed.
- **Free alternative:** already free

## Research and evidence tools (10)

### [aipoch/medical-research-skills](https://github.com/aipoch/medical-research-skills)
- Repo · **Our verdict:** Consider (needs operator decision)
- A library of medical-research agent skills (the README says 550+; we counted 602 distinct skill names in 605 SKILL.md files) covering literature review, study design, data analysis and academic writing, plus a skill auditor.
- **Safety:** Use with conditions — Dev-time research use only: never in the app or near the crisis path. Copy only the chosen skill folders, read each SKILL.md first, and have a human review every consent word. The decision record lists it as proposed, not adopted, so it is kept as 'Consider'.
- **Security scan:** Not fully scanned — Scan at commit 686e09d (17 Sep 2026). The 8 secrets hits are documentation examples (Benchling API docs and an API-design skill). Hidden characters in 21 files: 8 with zero-width spaces in comments and strings (a pattern typical of machine translation) and 13 with byte-order marks. The vulnerability check did not finish: osv started reading its 93 requirements.txt files but wrote no result.
- **Cost:** Free core, paid parts — No licence fee. A few skills we don't need (paper-2-web, scientific-podcast-summary, scientific-schematics, markitdown) reference OpenAI, Google or OpenRouter API keys.
- **Free alternative:** none found (the paid-API skills aren't needed; the skills we picked need no paid key)

### [expectedparrot/edsl](https://github.com/expectedparrot/edsl)
- Repo · **Our verdict:** Don't use
- A Python tool for designing surveys and running them on AI 'respondents' (simulated people) across many language models.
- **Safety:** Do not use — Simulated answers in place of real men's voices would be a validity failure. In the code, disable_remote_inference and disable_remote_cache default to False and offload_execution to True, so with an Expected Parrot key set, jobs run on their servers unless switched off.
- **Security scan:** Issues found — Full scan at dd4d737: 2,302 gitleaks hits, all generic-api-key (2,299 in tests/serialization, 2 in tests/caching, 1 in tests/language_models), so test cache-key hashes, not real secrets. osv on poetry.lock (198 packages): 12 critical, 108 high, 64 medium, 12 low groups. 0 hidden-character files; 252 pattern-scan lines (e.g. eval mentions, subprocess) not hand-checked here.
- **Cost:** Free core, paid parts — The code is free. Runs need model API keys or an Expected Parrot key; the README says the account 'comes with free credits'. Pricing not confirmed.
- **Free alternative:** The repo's own Ollama service (edsl/inference_services/services/ollama_service.py) avoids API fees but needs local compute. For MCSA the real alternative is consented, ethics-approved surveys of real men.

### [GitHub topic: social-science](https://github.com/topics/social-science)
- Topic list · **Our verdict:** Study only
- A list of social-science repos. Not scanned, for the same reason.
- **Safety:** Study only — Each repo needs its own scan before use.
- **Security scan:** Not scanned — A list page, not code.
- **Cost:** Free — Free.
- **Free alternative:** already free

### [GitHub topic: sociology](https://github.com/topics/sociology)
- Topic list · **Our verdict:** Study only
- A list of sociology repos. Not scanned: it is a list, not a repo. The four sociology repos you named were scanned.
- **Safety:** Study only — Each repo needs its own scan before use.
- **Security scan:** Not scanned — A list page, not code.
- **Cost:** Free — Free.
- **Free alternative:** already free

### [luwill/research-skills](https://github.com/luwill/research-skills)
- Repo · **Our verdict:** Consider (needs operator decision)
- Six Claude Code skills for academic work: literature search with measured recall, medical-imaging reviews, papers, proposals and two slide makers.
- **Safety:** Use with conditions — Research only: public literature, never participant data. Load single skill folders and re-scan pinned versions first.
- **Security scan:** Issues found — 2 secrets hits are file names in Zenodo test data (lit-search/tests/fixtures). 3 hidden-character files are deliberate test evidence. Per-lockfile scan (toolkit): 1 critical, 15 high, 13 medium, 2 low groups, mostly lit-search's uv.lock; counts cover the whole toolchain.
- **Cost:** Free core, paid parts — README says no API key is needed to start (screening can run on the host Claude Code); large runs can use any OpenAI-compatible endpoint, including local Ollama. An optional TypeSafe judgement API needs its own key (cost not checked); paper-slide-deck needs a Gemini key.
- **Free alternative:** Ollama run locally for lit-search screening (https://github.com/ollama/ollama, not scanned by us); scholar-slides instead of paper-slide-deck

### [ptreezh/sscisubagent-skills](https://github.com/ptreezh/sscisubagent-skills)
- Repo · **Our verdict:** Study only
- About 65 Chinese-language social-science research "expert" skill folders for AI agents (grounded theory, thematic analysis, network analysis and more).
- **Safety:** Use with conditions — Our verdict is "not needed now; single folders only if ever used". Skip the hook; the suicide analyser must never touch MCSA data (crisis-path lock); its "social integration" tool is not a validated measure.
- **Security scan:** Issues found — 0 secrets. 2 medium vulnerability groups (numpy 1.21.0 in two skills' requirements.txt). eval() on model formulas in system-dynamics tools. Counts cover the repo's whole toolchain.
- **Cost:** Free — No paid service required.
- **Free alternative:** already free

### [ReproNim/reproschema](https://github.com/ReproNim/reproschema)
- Repo · **Our verdict:** Consider (needs operator decision)
- A JSON-LD standard for describing questionnaires (items, activities, protocols) with versioning, multiple languages and validation.
- **Safety:** Use with conditions — Research programme only (R9: ethics-approved, consented, never shown to him or acted on automatically; PHQ-9 only with a clinician-run crisis route). Instrument terms need a lawyer check.
- **Security scan:** Clean — 0 secrets hits, 0 known-vulnerability groups (osv resolved 46 packages from a 6-line docs-build requirements.txt), no risky patterns, no hidden characters. The library submodule was empty here; it was scanned as its own entry.
- **Cost:** Free — No licence fee and no paid API found.
- **Free alternative:** already free

### [ReproNim/reproschema-library](https://github.com/ReproNim/reproschema-library)
- Repo · **Our verdict:** Consider (needs operator decision)
- A library of 90 questionnaire-based clinical, health and behavioural assessments, including PHQ-8, PHQ-9, GAD-7 and WHODAS, written in the ReproSchema format.
- **Safety:** Use with conditions — Research programme only (R9): ethics-approved and consented, never shown to the man or acted on automatically. PHQ-9 only with a clinician-run crisis route, because it asks about self-harm. A lawyer checks instrument terms.
- **Security scan:** Clean — 0 secrets, no lockfiles, 0 pattern hits, 0 hidden characters.
- **Cost:** Free — The repo is free; some instruments may carry their own licence terms or fees (not confirmed).
- **Free alternative:** already free

### [tiptreesystems/lacuna-research-mcp](https://github.com/tiptreesystems/lacuna-research-mcp)
- Repo · **Our verdict:** Don't use
- An MCP server that gives coding agents a map of machine-learning research: papers, directions, authors, venues and generated research proposals.
- **Safety:** Study only — No MCSA job. If used for AI-research reading, never put MCSA data in queries.
- **Security scan:** Clean — Commit b880228 (22 Oct 2026). 0 secrets, 0 vulnerability groups, no hidden characters.
- **Cost:** Free — No pricing stated; an optional client token sets its rate limit.
- **Free alternative:** already free

### [wentorai/research-plugins](https://github.com/wentorai/research-plugins)
- Repo · **Our verdict:** Consider (needs operator decision)
- An agent plugin with research skills plus tools for free scholarly databases. The README says 433 skills and 34 tools covering 18 free academic databases.
- **Safety:** Use with conditions — Research programme only, never in the app or near the crisis path. Copy only the chosen guide folders, read each SKILL.md first, and set our own contact e-mail. Public literature only, never participant data.
- **Security scan:** Clean — All 19 secrets hits are placeholder tokens in SKILL.md curl examples. 0 vulnerability groups. No hidden characters. No install hooks; package scripts only build, validate and catalogue.
- **Cost:** Free core, paid parts — The database tools are free. Some skills assume paid AI keys (OpenAI, Anthropic, Azure) or a Hugging Face token.
- **Free alternative:** Its own free-database tools; for AI-assisted screening, luwill/research-skills lit-search with a local Ollama model (https://github.com/luwill/research-skills, https://ollama.com), as noted in our toolkit

## UX and content (10)

### [Tim Gabe V1: Give Me 13 Minutes & I'll Grow Your App](https://www.youtube.com/watch?v=v1f9iYZ2GhQ)
- Video · **Our verdict:** Study only
- YouTube video by Tim Gabe (28 Jan 2026) on app growth, design and psychology. Audited point by point from the transcript you pasted.
- **Safety:** Study only — Each idea got a verdict in the UX audit (Adopt / Adapt / Let's talk). His numbers stay out of MCSA material until sourced.
- **Security scan:** Not scanned — A video, not code.
- **Cost:** Free — Free to watch. He sells design strategy calls.
- **Free alternative:** already free

### [Tim Gabe V10: Why Most SaaS Companies Will Die in 2026](https://www.youtube.com/watch?v=ZXWUg1e1PAs)
- Video · **Our verdict:** Study only
- YouTube video by Tim Gabe (7 Apr 2026) on app growth, design and psychology. Audited point by point from the transcript you pasted.
- **Safety:** Study only — Each idea got a verdict in the UX audit (Adopt / Adapt / Let's talk). His numbers stay out of MCSA material until sourced.
- **Security scan:** Not scanned — A video, not code.
- **Cost:** Free — Free to watch. He sells design strategy calls.
- **Free alternative:** already free

### [Tim Gabe V2: The New Way Apps Dominate in 2026](https://www.youtube.com/watch?v=yYs7iv81Ppk)
- Video · **Our verdict:** Study only
- YouTube video by Tim Gabe (31 Mar 2026) on app growth, design and psychology. Audited point by point from the transcript you pasted.
- **Safety:** Study only — Each idea got a verdict in the UX audit (Adopt / Adapt / Let's talk). His numbers stay out of MCSA material until sourced.
- **Security scan:** Not scanned — A video, not code.
- **Cost:** Free — Free to watch. He sells design strategy calls.
- **Free alternative:** already free

### [Tim Gabe V3: How a Chinese Unicorn App "Out-Addicts" Netflix](https://www.youtube.com/watch?v=7dCZrtH15zc)
- Video · **Our verdict:** Study only
- YouTube video by Tim Gabe (6 May 2026) on app growth, design and psychology. Audited point by point from the transcript you pasted.
- **Safety:** Study only — Each idea got a verdict in the UX audit (Adopt / Adapt / Let's talk). His numbers stay out of MCSA material until sourced.
- **Security scan:** Not scanned — A video, not code.
- **Cost:** Free — Free to watch. He sells design strategy calls.
- **Free alternative:** already free

### [Tim Gabe V4: I Studied 500+ Gamified Apps (Here's What Actually Works)](https://www.youtube.com/watch?v=LXX_qOA5D8E)
- Video · **Our verdict:** Study only
- YouTube video by Tim Gabe (11 May 2026) on app growth, design and psychology. Audited point by point from the transcript you pasted.
- **Safety:** Study only — Each idea got a verdict in the UX audit (Adopt / Adapt / Let's talk). His numbers stay out of MCSA material until sourced.
- **Security scan:** Not scanned — A video, not code.
- **Cost:** Free — Free to watch. He sells design strategy calls.
- **Free alternative:** already free

### [Tim Gabe V5: Our World Class App Design Formula](https://www.youtube.com/watch?v=wmTkiF23GRQ)
- Video · **Our verdict:** Study only
- YouTube video by Tim Gabe (2 Apr 2026) on app growth, design and psychology. Audited point by point from the transcript you pasted.
- **Safety:** Study only — Each idea got a verdict in the UX audit (Adopt / Adapt / Let's talk). His numbers stay out of MCSA material until sourced.
- **Security scan:** Not scanned — A video, not code.
- **Cost:** Free — Free to watch. He sells design strategy calls.
- **Free alternative:** already free

### [Tim Gabe V6: I Studied 10,000 Paywall Screens (THIS Makes People Pay)](https://www.youtube.com/watch?v=sYRhXB_ZcLI)
- Video · **Our verdict:** Study only
- YouTube video by Tim Gabe (18 May 2026) on app growth, design and psychology. Audited point by point from the transcript you pasted.
- **Safety:** Study only — Each idea got a verdict in the UX audit (Adopt / Adapt / Let's talk). His numbers stay out of MCSA material until sourced.
- **Security scan:** Not scanned — A video, not code.
- **Cost:** Free — Free to watch. He sells design strategy calls.
- **Free alternative:** already free

### [Tim Gabe V7: How To Solve The App Onboarding Paradox](https://www.youtube.com/watch?v=Aa89MC8jX2c)
- Video · **Our verdict:** Study only
- YouTube video by Tim Gabe (3 Jun 2026) on app growth, design and psychology. Audited point by point from the transcript you pasted.
- **Safety:** Study only — Each idea got a verdict in the UX audit (Adopt / Adapt / Let's talk). His numbers stay out of MCSA material until sourced.
- **Security scan:** Not scanned — A video, not code.
- **Cost:** Free — Free to watch. He sells design strategy calls.
- **Free alternative:** already free

### [Tim Gabe V8: The Twisted Psychology Behind Top 1% Apps](https://www.youtube.com/watch?v=nQKWYmrixCU)
- Video · **Our verdict:** Study only
- YouTube video by Tim Gabe (8 Jul 2026) on app growth, design and psychology. Audited point by point from the transcript you pasted.
- **Safety:** Study only — Each idea got a verdict in the UX audit (Adopt / Adapt / Let's talk). His numbers stay out of MCSA material until sourced.
- **Security scan:** Not scanned — A video, not code.
- **Cost:** Free — Free to watch. He sells design strategy calls.
- **Free alternative:** already free

### [Tim Gabe V9: How Raycast Reached a $100M+ Valuation (As a Small Startup)](https://www.youtube.com/watch?v=eWGNjTLK84c)
- Video · **Our verdict:** Study only
- YouTube video by Tim Gabe (13 May 2025) on app growth, design and psychology. Audited point by point from the transcript you pasted.
- **Safety:** Study only — Each idea got a verdict in the UX audit (Adopt / Adapt / Let's talk). His numbers stay out of MCSA material until sourced.
- **Security scan:** Not scanned — A video, not code.
- **Cost:** Free — Free to watch. He sells design strategy calls.
- **Free alternative:** already free

## 3D, graphics and media (9)

### [Autom8AI/Open-Higgsfield-AI](https://github.com/Autom8AI/Open-Higgsfield-AI)
- Repo · **Our verdict:** Don't use
- A studio for AI images, video, lip sync and "cinema" using 200+ models through Muapi.ai.
- **Safety:** Do not use — No licence, unclear provenance, paid API, and lip-sync and face tools clash with our no-photos rule.
- **Security scan:** Issues found — Commit d32d022 (25 Oct 2026). 1 secrets hit is an Airtable table id, not a key. Unsigned macOS app (README tells users to bypass Gatekeeper).
- **Cost:** Needs a paid service — Muapi.ai credits per generation (hosted version needs an account).
- **Free alternative:** none found

### [calesthio/openmontage](https://github.com/calesthio/openmontage)
- Repo · **Our verdict:** Don't use
- An AI-agent video production system: the agent researches, writes a script, makes or finds footage, narrates, edits and renders a video.
- **Safety:** Do not use — Agrees with our verdict. Its own README shows a free path exists, but the AGPL licence and the pull towards paid AI providers remain, and MCSA doesn't need generated videos.
- **Security scan:** Issues found — Commit 195eab2 (28 Oct 2026). 23 secrets hits: example auth headers in skill reference docs, fake keys in tests, and two non-secret strings (a model name and a model ID constant). None looked like real keys. 16 vulnerability groups (9 high) in remotion-composer's package-lock; requirements.txt is unpinned and wasn't scanned. 1 benign byte-order mark. 822 pattern lines, largely API-key, env-var and subprocess mentions. One skill pipes a vendor installer from curl into bash.
- **Cost:** Free core, paid parts — The code is free and there is a zero-key path. Most tools need paid API keys (README: 'more keys = more tools'). Its demo short is listed at $1.33 (the repo says).
- **Free alternative:** Our toolkit says to record course videos simply ourselves. If voice-over is needed, the repo's zero-key path uses Piper TTS (https://github.com/rhasspy/piper/releases, linked in its docs/PROVIDERS.md). We have not scanned Piper or confirmed that repo is still maintained.

### [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design)
- Repo · **Our verdict:** Consider (needs operator decision)
- An agent skill that draws diagrams (45 types, per its README) as one self-contained HTML and SVG file, matched to your brand colours and fonts.
- **Safety:** Use with conditions — Dev-time only: for project docs, never for men's data. Remove the Google Fonts link, or render offline, for anything shared. Read the SKILL.md before loading it. This verdict is new; not confirmed whether batch 2's 'UI and design skills' line covers this repo.
- **Security scan:** Issues found — Commit 0cf73c3 (27 Oct 2026). 0 secrets hits. 59 vulnerability groups (5 critical, 39 high), all in pillow in the CI-only .github/ci/python/uv.lock, so none are in the skill itself. Of 161 pattern lines, 94 are local scripts calling subprocess and most others are the word 'amplitude' in ridgeline charts (false positives). The 'ignore all previous instructions' hit is a test case in its own install scanner. No hidden characters.
- **Cost:** Free — No paid service needed. The one paid-API keyword hit (Runway/Kling/Luma) was a false positive: the word 'runway' in the Wardley diagram reference.
- **Free alternative:** already free

### [img2threejs/img2threejs](https://github.com/img2threejs/img2threejs)
- Repo · **Our verdict:** Don't use
- Agent skill that rebuilds an object from one reference image as code-only procedural Three.js (TypeScript) models, with quality gates.
- **Safety:** Study only — Nothing for MCSA to use. If ever tried, stay off the hosted mesh adapter: it uploads images to a third party.
- **Security scan:** Issues found — Commit 3e7099e: 105 vulnerability groups (12 critical, 60 high, 30 medium, 3 low), all in two optional uv.lock files (integrations/vision, integrations/glb_character_pipeline), mostly pillow. The 3 secrets hits are star-history chart tokens in README image links, not real secrets. Pattern hits are mostly 'amplitude' (false positive) and Python subprocess calls.
- **Cost:** Free — Skill is free; it runs inside an agent host (e.g. Claude Code). Costs of the hosted TRELLIS Space and sponsor services (Tripo, Hyper3D) are not confirmed in the repo.
- **Free alternative:** already free

### [mattpocock/course-video-manager](https://github.com/mattpocock/course-video-manager)
- Repo · **Our verdict:** Don't use
- The author's own tool for publishing course videos: editing metadata, AI-written descriptions, thumbnails, overlays and posting to social media.
- **Safety:** Do not use — No licence, so we can't reuse the code. Its migration discipline is a readable idea only.
- **Security scan:** Issues found — 1 secrets hit is in a test file (recorder-service.test.ts). Vulnerability groups: 5 critical, 47 high, 57 medium, 11 low, 3 unscored, across the whole toolchain. A prepare hook swaps the TypeScript compiler binary after every install.
- **Cost:** Needs a paid service — Code reads keys for Anthropic, Cloudinary and remove.bg; README needs Zapier, Buffer and Dropbox accounts; deploys to Vercel. Prices not confirmed.
- **Free alternative:** none found as a tool; our batch-2 note says record course videos simply

### [Pancat009/ai-avatar-skill](https://github.com/Pancat009/ai-avatar-skill)
- Repo · **Our verdict:** Study only
- A Claude Code skill that walks you through designing a virtual character. It outputs a profile, a roleplay system prompt, sample dialogue, image prompts and a 'consistency lock' (style, palette, negative prompts, seed).
- **Safety:** Use with conditions — Borrow only the consistency-lock idea for our 'Describe your avatar' house style. Leave out the roleplay system prompt and persona parts, and never use it to copy a real person's likeness. Read SKILL.md before loading it.
- **Security scan:** Clean — 0 secrets, no lockfiles, 0 pattern hits, 0 hidden characters.
- **Cost:** Free core, paid parts — The skill is free. Its README pairs it with image tools (jimeng-api-skill, comfyui, azure-openai-image-skill); hosted ones charge per image (prices not stated in the repo).
- **Free alternative:** ComfyUI (https://github.com/comfyanonymous/ComfyUI), matching the 'comfyui' pairing its README names; not scanned by us and link not confirmed in this check; runs locally but needs a capable GPU, and each model has its own licence

### [shader-effects-inc/shaders](https://github.com/shader-effects-inc/shaders)
- Repo · **Our verdict:** Don't use
- WebGPU visual effects (gradients, noise, glass, distortions, cursor effects) as components for React, Vue, Svelte, Solid and plain JavaScript, with a hosted design editor and CLI at shaders.com.
- **Safety:** Use with conditions — Telemetry would send data offshore from a man's phone without consent (POPIA s72 and our no-third-party-calls rule). If ever reconsidered: disableTelemetry, CSP connect-src kept closed, a build audit that fails on shaders.com requests, a static fallback, §12.3 approval, and never on help or crisis screens.
- **Security scan:** Issues found — Our 27 Oct scan (commit eb3df5c): 0 secrets and no malicious-looking code. Lockfiles hold 60 high and 4 critical vulnerability groups across the build and test toolchain. The main issue is default-on telemetry (Shader.svelte:26 disableTelemetry = false; endpoint shaders.com/api/telemetry; 5% sampling). Hidden-character hits are emoji joiners and a comment.
- **Cost:** Free core, paid parts — The repo says everything in the package is free. Pro (presets, website sections, HD rendering without a watermark) is paid through shaders.com/pricing; the repo does not state a price.
- **Free alternative:** Plain CSS gradients and animations, no library; our scan doc says a CSS gradient does 90% of it at no cost. No free replacement for the Pro preset library was found.

### [shinshin86/mesh-avatar-studio](https://github.com/shinshin86/mesh-avatar-studio)
- Repo · **Our verdict:** Study only
- Turns one illustration into an animated 2D mesh avatar that blinks, talks and turns its head. A coding agent rigs the avatar, a local editor fine-tunes it, and a WebGL runtime can drive it from webcam and microphone.
- **Safety:** Study only — Not in our docs before; this verdict is mine. Animated avatars could give pseudonymous video presence in gatherings, but our locked avatar is a generated image. Adding this would be a §12 decision, and the camera would have to stay on the device.
- **Security scan:** Issues found — 0 secrets hits; 0 hidden-character files. osv found 4 critical, 3 high, 6 medium, 1 low and 3 unscored groups across the whole toolchain: dev tools in package-lock (vite, vitest and related) and the native Cargo.lock (zip, paste, ttf-parser). The 18 pattern hits are child-process calls in local tools and tests, plus a telemetry note in vendor/mediapipe/README.md.
- **Cost:** Free core, paid parts — The editor and runtime are free. Making a new avatar relies on a coding agent (Claude Code or Codex) and, optionally, OpenAI image generation. Their costs aren't stated in the repo.
- **Free alternative:** None checked. The editor and runtime are already free; only avatar creation leans on a coding agent.

### [storytold/artcraft (getartcraft.com)](https://github.com/storytold/artcraft)
- Repo · **Our verdict:** Don't use
- Desktop app for AI image and video creation with 2D/3D compositing, posing and scene blocking; models run through ArtCraft's service or Grok, Midjourney, Sora and World Labs accounts.
- **Safety:** Study only — Not for the app (MCSA allows no photos). At most a marketing tool on the laptop, analytics off, nothing about real men uploaded.
- **Security scan:** Issues found — Commit 1f969a9 (23 Oct 2026). 39 secrets hits: test data, API-doc examples, plus committed PostHog public keys and a project token in package.json. 2 hidden-character files are byte-order marks.
- **Cost:** Free core, paid parts — App free; generation uses ArtCraft's service or your provider accounts. Prices not confirmed.
- **Free alternative:** none found

## Testing and QA (9)

### [airbnb/okreplay](https://github.com/airbnb/okreplay)
- Repo · **Our verdict:** Study only
- Records an Android or Java app's OkHttp network traffic to YAML 'tapes' and replays it in later tests, so tests don't depend on live servers. It works with JUnit and Espresso.
- **Safety:** Study only — The idea carries over: replay recorded responses so offline and failure tests are repeatable. Tapes are committed to source control, so they must never hold men's data. Our toolkit doesn't name okreplay; the verdict follows its line on native testing tools ('don't apply to a web app; their ideas do').
- **Security scan:** Not fully scanned — Top-level check only (licence and README) at commit 1e1805b (10 Jan 2022). No secrets, vulnerability or hidden-character scan was run.
- **Cost:** Free — No licence fee and no paid service mentioned in the README.
- **Free alternative:** already free

### [android/android-test](https://github.com/android/android-test)
- Repo · **Our verdict:** Study only
- Hosts Google's AndroidX Test libraries (including Espresso UI testing, runner, rules and orchestrator) and Bazel support for Android instrumentation tests.
- **Safety:** Study only — Safe to read. Espresso's ideas (test every user action, isolated test runs) are already covered by our Playwright journey tests.
- **Security scan:** Not fully scanned — Top-level check only (licence and README) at commit 43ce8c3 (29 Oct 2026). No secrets, vulnerability or hidden-character scan was run.
- **Cost:** Free — No licence fee.
- **Free alternative:** already free

### [appium/appium](https://github.com/appium/appium)
- Repo · **Our verdict:** Study only
- An open-source, WebDriver-based test automation framework for native, hybrid, mobile-web and desktop apps, extended with platform drivers, client libraries and plugins.
- **Safety:** Study only — Safe to read. Our view: because it can drive mobile browsers, it could one day check the PWA on real devices. Our toolkit's choice of Playwright as the single E2E tool still stands.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, package.json) at commit 0b85f15 (28 Oct 2026). No secrets, vulnerability or hidden-character scan was run. Its root package.json has a 'prepare' script that runs a rebuild.
- **Cost:** Free — No licence fee. The README mentions running tests on cloud device providers; those are third-party services and their prices were not checked.
- **Free alternative:** already free

### [FButros/IOSLocationSimulator](https://github.com/FButros/IOSLocationSimulator)
- Repo · **Our verdict:** Don't use
- C# command-line tool that sets or resets a fake GPS location on a connected iPhone via libimobiledevice.
- **Safety:** Do not use — Not named in our docs; it falls under the toolkit's line that native testing tools don't apply to a web app. Browser tests can fake location if ever needed.
- **Security scan:** Not fully scanned — Batch-4 licence and README check only. The code launches the external idevicesetlocation and ideviceimagemounter programs; nothing else confirmed.
- **Cost:** Free — Free (MIT).
- **Free alternative:** already free

### [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli)
- Repo · **Our verdict:** Adopted
- A command-line way for coding agents to drive a real browser, with a skill file; for clicking through and screenshotting user journeys.
- **Safety:** Use with conditions — Dev-time only, against local or staging with test data, never real men's data. Pin a stable version and re-scan it before use.
- **Security scan:** Clean — 0 secrets hits, 0 known vulnerabilities (5 packages in package-lock.json), no hidden characters. 3 pattern lines are its own process spawning and test/update scripts (expected for a CLI).
- **Cost:** Free — No paid service found.
- **Free alternative:** already free

### [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp)
- Repo · **Our verdict:** Adopted
- An MCP server that lets an AI client drive a browser through the page's accessibility tree, without screenshots or vision models.
- **Safety:** Use with conditions — Run with --isolated, bound to localhost, against staging only with test data. Avoid the Docker example's --no-sandbox and 0.0.0.0 settings.
- **Security scan:** Issues found — 1 secrets hit is the test server's TLS key (tests/testserver/key.pem), a fixture. Vulnerability groups: 2 high, 8 medium, 3 low, all in packages the lockfile marks dev-only (e.g. body-parser, qs, zod).
- **Cost:** Free — No paid service found.
- **Free alternative:** already free

### [mobile-dev-inc/Maestro](https://github.com/mobile-dev-inc/Maestro)
- Repo · **Our verdict:** Study only
- UI and end-to-end test framework using plain YAML flows for Android, iOS and web apps, with an MCP server for coding agents.
- **Safety:** Study only — Our toolkit lists Maestro with native tools that don't apply. Its README says it also tests web apps, but Playwright already covers MCSA, so one E2E tool stays the rule.
- **Security scan:** Issues found — gitleaks 0. osv 10 groups (5 high, 4 medium, 1 low), all in maestro-cli/mcp-viewer's lockfile (vite, nanoid, postcss, source-map-js); counts cover the toolchain. Analytics on by default (Analytics.kt). AI commands send screens to Maestro's own cloud API (api.copilot.mobile.dev). A debug.keystore is committed.
- **Cost:** Free core, paid parts — The repo says Maestro Cloud has a pricing page and a free 7-day trial. AI assertions call Maestro's cloud with a Maestro API key (cost not confirmed).
- **Free alternative:** Playwright CLI and MCP (https://github.com/microsoft/playwright-cli, https://github.com/microsoft/playwright-mcp), Apache-2.0, already chosen in our toolkit.

### [reticlehq/reticle](https://github.com/reticlehq/reticle)
- Repo · **Our verdict:** Don't use
- Dev-only SDK plus MCP tools that let a coding agent drive a running app and return a pass, fail or cannot-tell verdict with evidence.
- **Safety:** Use with conditions — I agree with our Don't use for now: Playwright already covers this and SvelteKit is unproven. If ever trialled: telemetry off, hook off, no dashboard link, staging only.
- **Security scan:** Issues found — Of 49 secrets hits, 48 are in test files; the other is a write-only PostHog project key in telemetry.ts (public by design). 1 medium vulnerability group (block-buffer 0.10.4 in a Tauri adapter's Cargo.lock). Counts cover the whole toolchain. Installer offered as curl | sh.
- **Cost:** Free core, paid parts — The Harness runs on the Reticle platform with credits (README: free credits for a new account, then a card starts a 14-day trial with 500 credits); enterprise licence keys are sold (docs/enterprise.md).
- **Free alternative:** Playwright CLI and MCP (our toolkit): https://github.com/microsoft/playwright-cli and https://github.com/microsoft/playwright-mcp

### [wix/Detox](https://github.com/wix/Detox)
- Repo · **Our verdict:** Study only
- A gray-box end-to-end test framework for React Native apps. Tests run on a real device or simulator and wait for the app's async work to settle, which cuts flaky results.
- **Safety:** Study only — Nothing unsafe seen. Its idea of waiting for the app to settle carries over to our Playwright tests; the tool itself does not.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, package.json); no secrets or vulnerability scan was run. package.json has a 'prepare' script that sets up husky git hooks in its own dev repo.
- **Cost:** Free — No paid service seen in the README.
- **Free alternative:** already free

## Post-quantum cryptography (8)

### [Cloudflare: post-quantum support by browser (updated 24 Jun 2026)](https://developers.cloudflare.com/ssl/post-quantum-cryptography/pqc-support/)
- Source used to check · **Our verdict:** Study only
- Which browsers already use post-quantum key exchange; basis for "MCSA needs no post-quantum library".
- **Safety:** Safe to use — Used as evidence only.
- **Security scan:** Not scanned — A reference, not code.
- **Cost:** Free — Free to read.
- **Free alternative:** already free

### [Dubey & Varshney, post-quantum readiness of the internet (arXiv 2606.16473)](https://arxiv.org/pdf/2606.16473)
- Source used to check · **Our verdict:** Study only
- Measured 49.3% of key exchanges across 32,011 domains using post-quantum methods.
- **Safety:** Safe to use — Used as evidence only.
- **Security scan:** Not scanned — A reference, not code.
- **Cost:** Free — Free to read.
- **Free alternative:** already free

### [knethteo/pqc-posture](https://github.com/knethteo/pqc-posture)
- Repo · **Our verdict:** Don't use
- A small Python (FastAPI) dashboard that shows which hosts in a Tenable Vulnerability Management account are not yet quantum-safe; also ships as a Claude Code skill.
- **Safety:** Study only — Harmless as a local tool, but it needs Tenable API keys and stores them unencrypted; the Dockerfile binds to 0.0.0.0 (all interfaces).
- **Security scan:** Clean — 0 secrets hits, no risky patterns, no hidden characters; the vulnerability check resolved 43 packages from requirements.txt and found 0. requirements.txt uses open ranges (>=), so a later install can pull different versions.
- **Cost:** Needs a paid service — README says it is built for Tenable Vulnerability Management; Batch2 doc records Tenable as paid. Price not confirmed.
- **Free alternative:** pqc-tools scanner, run once on our code with no key (https://github.com/quantakrypto/pqc-tools; Apache-2.0; our scan found vulnerable packages in its toolchain), plus our Node 22.20+ and TLS X25519MLKEM768 check

### [open-quantum-safe/liboqs](https://github.com/open-quantum-safe/liboqs)
- Repo · **Our verdict:** Study only
- C library of post-quantum key exchange and signature algorithms (including NIST ML-KEM, ML-DSA, SLH-DSA) with a common API and tests.
- **Safety:** Study only — Consistent with our verdict: MCSA needs Node 22.20+ and a TLS host offering X25519MLKEM768, not this library. liboqs stays a reference only.
- **Security scan:** Clean — gitleaks 83 hits, all 'length_secret_key' size fields in algorithm source files: false positives. osv 1 critical group in certifi, in a maintainer script's requirements.txt only. Counts cover the toolchain.
- **Cost:** Free — Free.
- **Free alternative:** already free

### [pq-code-package/mlkem-native](https://github.com/pq-code-package/mlkem-native)
- Repo · **Our verdict:** Study only
- Portable C90 implementation of ML-KEM (FIPS 203), the post-quantum key exchange, with formal proofs of memory safety and constant-time assembly.
- **Safety:** Study only — Maintained reference if app-level post-quantum crypto is ever needed. For now MCSA only needs Node 22.20+ and a TLS host offering X25519MLKEM768.
- **Security scan:** Clean — 0 secrets and 0 hidden characters at commit 08e1f38. Of 57 pattern hits, 56 are subprocess calls in its own build, proof and test scripts and 1 is a curl in a CI workflow hashing its own archive. No package lockfiles osv could read (plain C; a Nix flake.lock).
- **Cost:** Free — No paid parts found.
- **Free alternative:** already free

### [PQClean/PQClean](https://github.com/PQClean/PQClean)
- Repo · **Our verdict:** Don't use
- Clean, standalone C implementations of the NIST post-quantum schemes (e.g. ML-KEM, ML-DSA, HQC, Classic McEliece, Falcon, SPHINCS+), meant to be built into other libraries.
- **Safety:** Do not use — Retired, unaudited crypto. MCSA needs no post-quantum library anyway: Node 22.20+ plus a TLS host offering X25519MLKEM768.
- **Security scan:** Clean — 0 secrets and no vulnerable packages found. Pattern hits are a C function named eval in the McEliece code, test-helper subprocess calls and a pull_request_target CI workflow. The code itself is unaudited, by its own account.
- **Cost:** Free — No cost found.
- **Free alternative:** mlkem-native (https://github.com/pq-code-package/mlkem-native) or liboqs (https://github.com/open-quantum-safe/liboqs), both named in its README and in our Batch 2 doc; MCSA needs neither today

### [quantakrypto/pqc-tools](https://github.com/quantakrypto/pqc-tools)
- Repo · **Our verdict:** Consider (needs operator decision)
- Post-quantum readiness tools: qScan finds quantum-vulnerable crypto in code, plus an MCP server, a CI Action, a conformance tester (Sieve) and a live TLS/SSH prober (qProbe).
- **Safety:** Use with conditions — Run qScan once on our code without --triage, as a dev-time check; never pass our code to the LLM triage. Don't run qProbe on endpoints we don't own.
- **Security scan:** Issues found — 18 secrets hits are test fixtures, benchmark corpus files, detector code, a bundled Action build and a README example. Most vulnerability groups sit in deliberately vulnerable benchmark corpora (go.mod, pom.xml, requirements.txt); the root package-lock has brace-expansion 5.0.9 (3 groups, up to 7.5). Counts cover the whole toolchain.
- **Cost:** Free core, paid parts — Optional --triage and qremediate --llm need an Anthropic or OpenAI-compatible API key; the README offers commercial support.
- **Free alternative:** Run qScan without --triage (deterministic, no key): https://github.com/quantakrypto/pqc-tools/tree/main/packages/qscan

### [scottdhughes/post-quantum-mcp](https://github.com/scottdhughes/post-quantum-mcp)
- Repo · **Our verdict:** Don't use
- An MCP server that lets an AI agent use post-quantum crypto from liboqs: generating keys, encrypting, signing and building hybrid X25519 + ML-KEM-768 envelopes.
- **Safety:** Do not use — Its SECURITY_AUDIT.md says it is an "Internal hardening review — not an external third-party audit" of a research/prototyping server, and the README says liboqs isn't for production. Putting crypto keys through an agent's context is the wrong pattern for us.
- **Security scan:** Issues found — All 227 secrets hits are test or example data: 223 in AES-GCM test vectors and 4 truncated example outputs in the README. osv found 7 critical, 49 high, 50 medium and 12 low groups across uv.lock and the optional relay worker's package-lock (whole toolchain). No pattern hits and no hidden characters.
- **Cost:** Free — Free code and free liboqs. It has an optional relay set up for Cloudflare Workers (deploy/relay/worker/wrangler.toml); whether that costs anything is not confirmed.
- **Free alternative:** already free

## Blockchain (7)

### [bitcoin/bitcoin](https://github.com/bitcoin/bitcoin)
- Repo · **Our verdict:** Don't use
- The reference Bitcoin node software: it joins the Bitcoin network, checks blocks and transactions, and has an optional wallet and GUI.
- **Safety:** Do not use — Nothing unsafe was found in what we read, but we read very little. It is out of scope for MCSA for the deletion-rights reason in our batch 2 verdict.
- **Security scan:** Not fully scanned — Top-level files only (licence, README, SECURITY.md at commit 6ed5aad, 29 Oct 2026). No secrets, vulnerability or pattern scan was run on the code.
- **Cost:** Free — The software is free. Running a node would need a server and storage, which MCSA has no reason to pay for.
- **Free alternative:** already free

### [ethereum/go-ethereum](https://github.com/ethereum/go-ethereum)
- Repo · **Our verdict:** Don't use
- The Go implementation of the Ethereum protocol's execution layer (README): the geth node and related command-line tools.
- **Safety:** Do not use — Batch 2 puts all 7 blockchain repos under 'Don't use': a permanent ledger conflicts with the right to deletion. I agree.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, file list at commit a0cba16). No secrets or vulnerability scan was run on this repo.
- **Cost:** Free — No licence fee. Running a node would still cost servers and bandwidth (not costed).
- **Free alternative:** already free

### [hyperledger/fabric](https://github.com/hyperledger/fabric)
- Repo · **Our verdict:** Don't use
- Enterprise distributed-ledger (blockchain) platform with a modular, pluggable design; current LTS is v2.5.x per its README.
- **Safety:** Do not use — Wrong purpose for a privacy-first men's app; deletion rights matter more than tamper-proof history here.
- **Security scan:** Not fully scanned — Batch 2 checked top-level files and licence only (commit 0a669a8, 26 Oct 2026). Its go.mod was not run through osv-scanner.
- **Cost:** Free — No licence fee; running a network needs our own servers (how many not confirmed).
- **Free alternative:** already free

### [monero-project/monero](https://github.com/monero-project/monero)
- Repo · **Our verdict:** Don't use
- Reference implementation of the Monero private digital currency: node daemon, wallet and peer-to-peer network.
- **Safety:** Do not use — Consistent with our verdict on all blockchain repos: no fit for a privacy-first, deletable-data men's app.
- **Security scan:** Not fully scanned — Top-only check: licence and README read at commit 3fd0f88; no secrets, vulnerability or pattern scan was run.
- **Cost:** Free — Software is free; running a node needs your own machine.
- **Free alternative:** already free

### [solana-labs/solana](https://github.com/solana-labs/solana)
- Repo · **Our verdict:** Don't use
- The original Solana blockchain validator code, now a public archive. The README points to Agave (anza-xyz/agave) as the current validator.
- **Safety:** Do not use — Archived code gets no fixes here, and a blockchain has no fit with a privacy-first app built around deletion.
- **Security scan:** Not fully scanned — Top-level files and licence only (no secrets, vulnerability or pattern scan). Last commit 2025-01-22. The README's build steps install Rust by piping curl to a shell.
- **Cost:** Free — Free code. Running a validator would need real servers, but that's irrelevant for us.
- **Free alternative:** already free

### [unionlabs/union](https://github.com/unionlabs/union)
- Repo · **Our verdict:** Don't use
- A zero-knowledge interoperability layer for passing messages and assets between blockchains (Cosmos/IBC and EVM chains). It includes a node, a prover, a relayer, contracts and a TypeScript SDK.
- **Safety:** Do not use — On-chain records are permanent, which conflicts with MCSA's deletion promise and POPIA duties. It has no MCSA job.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, manifests); no secrets or vulnerability scan was run.
- **Cost:** Free — The code is free. Running nodes or making on-chain transactions would cost money; not checked.
- **Free alternative:** already free

### [zama-ai/fhevm](https://github.com/zama-ai/fhevm)
- Repo · **Our verdict:** Don't use
- The core framework of Zama's confidential blockchain protocol: smart contracts on Ethereum-style chains that compute on encrypted data using fully homomorphic encryption.
- **Safety:** Do not use — A permanent ledger clashes with a man's right to have his data deleted. Batch 2 rejects 'the 7 blockchain repos' as a group; FHEVM is on that top-level-check list but not named individually in the doc.
- **Security scan:** Not fully scanned — Top-level check only (sparse clone: licence and README); gitleaks, OSV and pattern scans were not run on this repo.
- **Cost:** Paid — The repo says it is free only for development, research, prototyping and experimentation; any commercial use needs Zama's paid patent licence. Whether MCSA would count as commercial is not confirmed.
- **Free alternative:** none found

## Learning and reference lists (6)

### [JStumpp/awesome-android](https://github.com/JStumpp/awesome-android)
- Repo · **Our verdict:** Study only
- Curated list of Android libraries and resources (UI, networking, testing, debugging and more).
- **Safety:** Study only — Reference only; any library it lists would need its own scan and §12 approval, and native ones don't fit the PWA.
- **Security scan:** Not fully scanned — Batch-4 licence and README check only; it's a list, so linked projects were not scanned.
- **Cost:** Free — Free; it advertises Instabug's paid plans, which we don't need.
- **Free alternative:** already free

### [ossu/computer-science](https://github.com/ossu/computer-science)
- Repo · **Our verdict:** Adopted
- A free, self-taught computer science curriculum built from online university courses, organised like a degree.
- **Safety:** Safe to use — Used as a checklist for what a top app needs (section 6 of our 27 Oct scan); it pointed to gaps like idempotent offline writes and shared rate limits.
- **Security scan:** Clean — 0 secrets; no code or lockfiles, so no packages to scan; no pattern hits.
- **Cost:** Free core, paid parts — Its FAQ requires learning materials to be free; certificates are paid add-ons, and Coursera removed audit access in July 2025 for the Coursera courses it lists.
- **Free alternative:** Not confirmed; its FAQ says OSSU is reviewing free replacements for the remaining Coursera courses.

### [Premchand006/awesome-edge-ai](https://github.com/Premchand006/awesome-edge-ai)
- Repo · **Our verdict:** Don't use
- A learning roadmap for running AI on devices, from Linux basics to on-device inference. It has sample projects (ONNX Runtime on CPU, Jetson, Raspberry Pi + Hailo) and annotated courses.
- **Safety:** Safe to use — A general learning guide, not a defence tool, but its use-case table lists smart-city/security multi-camera analytics, number-plate recognition and driver monitoring. So our Batch 2 grouping with surveillance tools is partly fair. 'Don't use' stands because it has no MCSA job.
- **Security scan:** Clean — 0 secrets, no vulnerable packages found, 0 pattern hits, 0 hidden characters.
- **Cost:** Free — Free to read. Some samples need hardware (Jetson, Pi + Hailo); the starter project runs on a normal CPU.
- **Free alternative:** already free

### [quemsah/awesome-claude-plugins](https://github.com/quemsah/awesome-claude-plugins)
- Repo · **Our verdict:** Don't use
- An auto-crawled "top 100" list of Claude Code plugin repositories, with a crawler and a Next.js website.
- **Safety:** Study only — Reading the list is harmless, but every linked repo is unscanned and some ask for broad access. Any pick needs its own scan.
- **Security scan:** Issues found — 1 secrets hit is an IndexNow key in ui/scripts/indexnow.mjs (public by design). Vulnerability groups (2 critical, 8 high) are in its own crawler and UI lockfiles; counts cover the whole toolchain.
- **Cost:** Free — No paid service to read the list.
- **Free alternative:** already free

### [Solido/awesome-flutter](https://github.com/Solido/awesome-flutter)
- Repo · **Our verdict:** Study only
- A curated list of Flutter libraries, tools, tutorials and example apps.
- **Safety:** Study only — Our toolkit rejects Flutter as a framework for MCSA; the list is reference reading at most. Each linked project would need its own scan.
- **Security scan:** Not fully scanned — Top-level files only (README, contributing, source). It contains no code; listed projects were not scanned.
- **Cost:** Free — The list is free; the sponsor it advertises (Stream) is a paid service and not needed.
- **Free alternative:** already free

### [vsouza/awesome-ios](https://github.com/vsouza/awesome-ios)
- Repo · **Our verdict:** Study only
- A curated list of iOS libraries, tools, courses and resources, grouped by topic (analytics, accessibility, networking, media and more).
- **Safety:** Study only — Fine as reading. Any linked library needs its own scan and §12 approval before use, and native code won't fit our stack anyway.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, Dangerfile). It is a Markdown list with no runnable package. The linked repos were not scanned.
- **Cost:** Free — Free list. The README has a Ko-fi 'Buy me a coffee' link and the repo holds sponsor banner images; some linked tools may be paid (not checked).
- **Free alternative:** already free

## Backend, data and jobs (5)

### [duckdb/duckdb-wasm](https://github.com/duckdb/duckdb-wasm)
- Repo · **Our verdict:** Study only
- The DuckDB analytics database compiled to WebAssembly, so SQL queries over Parquet, CSV, JSON and Arrow files can run inside a browser or Node.
- **Safety:** Study only — Never on men's data in the browser. The only plausible use is analysing anonymised research exports locally, and that would need a §12 decision. This verdict is new; our docs have no named verdict for it.
- **Security scan:** Not fully scanned — Top-level files only (commit 1f85a50, 22 Oct 2026). No secrets or vulnerability scan was run, although yarn.lock and Cargo.lock exist.
- **Cost:** Free — No licence fee or paid service found in what we read.
- **Free alternative:** already free

### [sqlite/sqlite](https://github.com/sqlite/sqlite)
- Repo · **Our verdict:** Study only
- Source code for the SQLite embedded database engine. This is a Git mirror; the official repository is in Fossil at sqlite.org.
- **Safety:** Study only — Our earlier docs have no verdict for it; this one is mine. Nothing to add now. A browser SQLite could only become an offline-store option if our own offline sync proves too weak, and that's a §12 decision.
- **Security scan:** Not fully scanned — Top-level files and licence only (no secrets, vulnerability or pattern scan). The README notes Git mirror check-in names differ from the official Fossil ones (see manifest.uuid).
- **Cost:** Free — Public domain, no fees.
- **Free alternative:** already free

### [supabase/supabase](https://github.com/supabase/supabase)
- Repo · **Our verdict:** Don't use
- A Postgres development platform: hosted Postgres with auth, auto-generated APIs, realtime, functions, storage, vectors and a dashboard. It can also be self-hosted.
- **Safety:** Do not use — Putting men's data on another hosted platform adds offshore-transfer and trust questions (B5) for no gain. Our own Postgres on Fly.io already covers this.
- **Security scan:** Not fully scanned — Top-level files and licence only (no secrets, vulnerability or pattern scan).
- **Cost:** Free core, paid parts — The software is open, but the README presents it first as a hosted platform. Prices aren't in the repo. Self-hosting still needs servers.
- **Free alternative:** Our own Postgres (https://www.postgresql.org/), already in the stack. Supabase's self-host option is the other free route.

### [trigger.dev (website and cloud)](https://trigger.dev)
- Website · **Our verdict:** Don't use
- Background-job platform: a managed cloud, plus open-source code you can host yourself (scanned separately as triggerdotdev/trigger.dev).
- **Safety:** Study only — Not needed: run-once jobs use Postgres advisory locks inside the database we already have.
- **Security scan:** Not scanned — Website not scanned; the code repo is in the repo list.
- **Cost:** Free core, paid parts — Managed cloud is paid; self-hosting needs servers, Postgres and Redis.
- **Free alternative:** Postgres advisory locks (built into PostgreSQL; docs §13.3): https://www.postgresql.org/docs/16/explicit-locking.html

### [triggerdotdev/trigger.dev](https://github.com/triggerdotdev/trigger.dev)
- Repo · **Our verdict:** Consider (needs operator decision)
- A TypeScript platform for long-running background jobs and AI workflows, with retries, queues, cron schedules and human-approval waits. You can use the managed cloud or host it yourself.
- **Safety:** Use with conditions — If ever used: self-host only, turn telemetry off, replace every default key, and remember there is no role separation without the RBAC plugin (whether it is paid is not confirmed). For the C8 run-once jobs our toolkit chose Postgres advisory locks, so trigger.dev is a fallback, not the plan.
- **Security scan:** Issues found — The 117 secrets hits are test files, webhook sample payloads, doc examples and false positives in a model-price catalogue. Dev-default ENCRYPTION_KEY values appear in .env.schema, docker compose and CI, so they must be replaced on any self-host. Vulnerability groups: 23 critical, 393 high, 249 medium, 40 low, 17 unscored, across the whole monorepo including e2e fixture lockfiles. 8 files have hidden characters, all benign (emoji joiners in worker log messages, zero-width and BOM characters in webhook sample JSON); the .meta summary says 0.
- **Cost:** Free core, paid parts — Self-hosting is free software, but it still needs servers plus Postgres and Redis. The managed cloud is a paid service (pricing not checked).
- **Free alternative:** Postgres advisory locks, already built into our database: https://www.postgresql.org/docs/16/explicit-locking.html

## Defence, OSINT and DDIL (5)

### [Dev-next-gen/orodruin](https://github.com/Dev-next-gen/orodruin)
- Repo · **Our verdict:** Don't use
- Self-hosted OSINT platform that puts live world data (events, vessels, aircraft, public cameras, cyber feeds) on a 2D/3D map with an AI analyst that drives the interface.
- **Safety:** Do not use — Surveillance and OSINT tooling has no place in MCSA; our offline-first design already covers what DDIL means for us.
- **Security scan:** Issues found — 0 secrets hits. osv: 2 critical, 6 high, 13 medium, 2 low, 2 unscored groups across its frontend and backend toolchain. Uses Shodan for exposed-device search.
- **Cost:** Free core, paid parts — README says it runs on free/public APIs; its key list notes ACLED API access needs a Research/Partner/Enterprise tier and OpenSanctions' API is paid (bulk data free). Hosted LLM costs if not local.
- **Free alternative:** A local model in place of a hosted LLM, and OpenSanctions' free bulk download (both stated in the repo).

### [markqvist/Reticulum](https://github.com/markqvist/Reticulum)
- Repo · **Our verdict:** Don't use
- A Python networking stack for encrypted, self-configuring mesh networks over radio, serial or IP, working on very low bandwidth.
- **Safety:** Do not use — Licence conflicts with any future MCSA AI work, and it doesn't fit a PWA. Our offline-first design already covers what DDIL means for us.
- **Security scan:** Not fully scanned — 10 secrets hits are example config keys in docs and rnsd.py's commented sample config, plus test vectors in tests/identity.py (not real). 105 pattern lines, 77 of them in its rngit git utility. No lockfile, so no vulnerability check.
- **Cost:** Free — No licence fee; radio hardware would cost money.
- **Free alternative:** already free

### [palantir/defense-sdk-examples](https://github.com/palantir/defense-sdk-examples)
- Repo · **Our verdict:** Don't use
- Two example React apps (Defense Ontology Explorer, Gotham API Explorer) that call Palantir's Defense SDK and Gotham APIs.
- **Safety:** Do not use — Defence and surveillance tooling conflicts with a privacy-first men's mental-health app; our offline-first design already covers DDIL for us. Agrees with our batch 2 verdict.
- **Security scan:** Clean — 0 secrets hits, 0 suspicious patterns, 0 hidden characters at commit ce576e0. No lockfile, so dependency vulnerabilities could not be checked. The two .npmrc files are empty; the repo also commits .env files, which were not read (our rule).
- **Cost:** Needs a paid service — The Defense Ontology app needs an environment with the Defense Ontology installed (README: "reach out to your Palantir representative"). The Gotham explorer README mentions a free AIP Developer Tier account.
- **Free alternative:** none found (not needed for MCSA)

### [TamTunnel/TacticalMesh](https://github.com/TamTunnel/TacticalMesh)
- Repo · **Our verdict:** Don't use
- A mesh command-and-control platform for edge nodes such as military radios in contested or infrastructure-denied environments.
- **Safety:** Do not use — Defence tool; conflicts with a privacy-first men's app. Our offline-first design already covers what DDIL means for us.
- **Security scan:** Issues found — 0 secrets hits. osv: 4 critical, 54 high, 57 medium, 3 low groups across the frontend lockfile and Python requirements, including python-jose 3.3.0, ecdsa and starlette in the backend. 32 pattern lines, mostly the word 'telemetry' in its node-monitoring code, plus one subprocess call.
- **Cost:** Free — No licence fee; self-hosted servers would cost money.
- **Free alternative:** already free

### [u485349-coder/OpenFoundry](https://github.com/u485349-coder/OpenFoundry)
- Repo · **Our verdict:** Don't use
- An 'operational intelligence' platform in Rust, with a SvelteKit web app. It joins data from many systems into one view, with workflows, ontology modelling and an AI copilot.
- **Safety:** Do not use — A platform for pooling an organisation's data into one view clashes with a pseudonymous, privacy-first men's app. Our docs group it with the defence and surveillance tools. Its README pitches aviation, healthcare, insurance and the public sector rather than defence, but the 'no fit' verdict stands.
- **Security scan:** Issues found — 0 secrets hits. Vulnerability groups: 9 critical, 33 high, 63 medium, 16 low, 29 unscored, from Cargo.lock and pnpm-lock.yaml. The pattern hits are paid-AI endpoint defaults and an .env.example placeholder. No hidden characters. There is no security policy: SECURITY.md is empty.
- **Cost:** Free core, paid parts — The platform is free. Its AI features default to paid OpenAI or Anthropic APIs; the AI-service migration also seeds a 'Local Ollama' provider (llama3.1:8b), not tested.
- **Free alternative:** none found (not needed for MCSA)

## Systems safety and resilience (5)

### [App-vNext/Polly](https://github.com/App-vNext/Polly)
- Repo · **Our verdict:** Study only
- .NET library for resilience patterns: retry, circuit breaker, hedging, timeout, rate limiter and fallback.
- **Safety:** Study only — Not named in our docs; this is a new assessment. Useful only as a pattern reference for keeping the help path working when calls fail (timeouts, retries, fallbacks).
- **Security scan:** Not fully scanned — Batch-4 licence and README check only (no gitleaks or osv run). Nothing beyond that is confirmed.
- **Cost:** Free core, paid parts — The repo says that from 16 Nov 2026 companies earning at least US$20,000 from a product using Polly are asked US$20/month, for the next major version only; existing versions and indirect use via Microsoft.Extensions.Resilience owe nothing.
- **Free alternative:** Existing Polly versions stay fee-free (the repo says). No free Node equivalent was found in our scanned set.

### [chaos-maker-dev/chaos-maker](https://github.com/chaos-maker-dev/chaos-maker)
- Repo · **Our verdict:** Adopted
- Deliberately injects failures into a web app during browser tests: slow or failed requests, broken WebSockets and SSE streams, service-worker faults, broken UI. Packages exist for Playwright, Cypress, WebdriverIO and Puppeteer.
- **Safety:** Use with conditions — Test-only devDependency, never shipped to men. Pin and re-scan the version, and run it against local or staging builds only.
- **Security scan:** Issues found — Commit 110bf7e (4 Jul 2026). 0 secrets hits. 131 vulnerability groups (4 critical, 62 high) in bun.lock, from its whole dev toolchain (vite, nanoid, postcss, astro docs), not shown to be in the published packages. Re-scan the version we pin. The root 'prepare: husky' script is dev-only. No hidden characters. Its 28 pattern lines are test and docs-build scripts (child_process, page.$eval) and lockfile entries.
- **Cost:** Free — No paid service found.
- **Free alternative:** already free

### [resilience4j/resilience4j](https://github.com/resilience4j/resilience4j)
- Repo · **Our verdict:** Study only
- Java fault-tolerance library: circuit breaker, rate limiter, retry, bulkhead and time limiter decorators, plus result caching.
- **Safety:** Study only — No earlier MCSA verdict; this one is new from this review. The circuit-breaker and retry patterns are worth copying as ideas for our Node calls on the help path.
- **Security scan:** Not fully scanned — Licence and README check only (top-level files, commit b7c0069); no secrets, vulnerability or pattern scan was run.
- **Cost:** Free — No paid parts found in the README.
- **Free alternative:** already free

### [Shopify/toxiproxy](https://github.com/Shopify/toxiproxy)
- Repo · **Our verdict:** Adopted
- A TCP proxy for tests that adds latency, drops, bandwidth limits and timeouts on demand, controlled over an HTTP API.
- **Safety:** Use with conditions — Dev and CI only, never in production; bind the API to localhost or set TOXIPROXY_AUTH_TOKEN; use a build made with a patched Go. Still needs §12.3 approval as a new dependency.
- **Security scan:** Issues found — 1 gitleaks hit is a false positive (the CLI's upstream flag in an end-to-end test script). osv: 14 unscored Go standard-library advisories matched to the go.mod version (go 1.27.0), not checked against a built binary. One CI workflow uses pull_request_target (CI-only).
- **Cost:** Free — No licence fee and no paid service.
- **Free alternative:** already free

### [tmobile/monarch](https://github.com/tmobile/monarch)
- Repo · **Our verdict:** Study only
- A Chaos Toolkit extension that runs targeted failure experiments (blocked traffic, latency, packet loss, crashed instances) on apps hosted on Cloud Foundry.
- **Safety:** Study only — Fine to read for experiment ideas. Our toolkit lists it with the 'native chaos tools', but its README shows a server-side Cloud Foundry tool, not a native mobile one. The verdict stands: it can't target Fly.io, and Toxiproxy plus chaos-maker cover the same job.
- **Security scan:** Not fully scanned — Top-level check only (licence, README, manifest, Dockerfile); no secrets or vulnerability scan was run. The Dockerfile downloads the BOSH and cf CLIs at build time without checksum checks.
- **Cost:** Free — No licence fee. It needs a Cloud Foundry platform, which MCSA doesn't run.
- **Free alternative:** already free

## App functionality (other) (4)

### [calcom/cal.com (cal.com)](https://github.com/calcom/cal.com)
- Repo · **Our verdict:** Don't use
- Scheduling and booking. The repo is now "Cal.diy", the MIT community edition with enterprise features removed; the hosted Cal.com is a paid SaaS.
- **Safety:** Do not use — MCSA already has its own bookings (migration 0017). Booking a pro is health-adjacent data; keep it in our SA-hosted store.
- **Security scan:** Not fully scanned — Commit a5ee96f (30 Oct 2026). Licence and README check only (very large repo).
- **Cost:** Free core, paid parts — Free plan for individuals; Teams $16 and Organizations $37 per user per month (cal.com page); enterprise custom.
- **Free alternative:** Our own bookings (built)

### [erosson/freecbt](https://github.com/erosson/freecbt)
- Repo · **Our verdict:** Study only
- A cross-platform CBT (cognitive behavioural therapy) thought-record app built with React Native and Expo, forked from Quirk.
- **Safety:** Study only — Study it for the Tools and journal design only. GPL code isn't copied.
- **Security scan:** Issues found — Commit d50d88c (9 Jan 2026). 1 secrets hit in expo54/eas.json is an App Store Connect issuer ID: an identifier, not a private key (the key is referenced by file path). 151 vulnerability groups (6 critical, 96 high) in yarn.lock, from its whole toolchain. 9 hidden-character files, all benign (emoji joiners, Persian zero-width non-joiners). No pattern hits.
- **Cost:** Free — No licence fee. Its privacy policy says the service is provided at no cost.
- **Free alternative:** already free

### [Flaque/quirk](https://github.com/Flaque/quirk)
- Repo · **Our verdict:** Study only
- Unmaintained React Native/Expo CBT thought-record app (spot distortions, reframe thoughts, check-ups).
- **Safety:** Study only — Study the CBT and journal design only. Our batch-2 report did not list Quirk's committed keys; they should be added there. Never reuse them.
- **Security scan:** Issues found — 10 gitleaks hits look like real committed keys, not test fixtures: Segment write keys (src/stats.ts and bundles), Amplitude keys, a Fabric apiSecret and a Google Maps key in AndroidManifest.xml. osv: 23 critical, 111 high, 74 medium, 12 low, 5 unscored groups across its whole toolchain. 15 hidden-character files are emoji joiners (benign).
- **Cost:** Free — Code is free; the old app charged a subscription (the README says US$5.99/month) through an in-app purchase SDK, not relevant to study.
- **Free alternative:** already free

### [glaido.com](https://glaido.com)
- Website · **Our verdict:** Not assessed
- Not known: the site could not be opened from here, and search found only unrelated apps.
- **Safety:** Study only — Nothing about it is confirmed; tell Claude what it is for and it can be re-checked.
- **Security scan:** Not scanned — Not opened (blocked here).
- **Cost:** Free — Not confirmed.
- **Free alternative:** not assessed

## Gatherings, video and streaming (4)

### [bluenviron/mediamtx](https://github.com/bluenviron/mediamtx)
- Repo · **Our verdict:** Consider (needs operator decision)
- A ready-to-use live media server written in Go. It takes in, converts, records and plays back live audio and video over WebRTC, HLS, RTSP, SRT and other protocols.
- **Safety:** Use with conditions — Only after a §12 decision: authentication on, audio-first, server under our control, and a fresh scan of the release we pin. Our toolkit's first pick for gatherings is owncast; it lists mediamtx as the other free option.
- **Security scan:** Issues found — Commit f2489d9 (27 Oct 2026). 8 secrets hits, all test fixtures or doc examples (test RSA keys under internal/, example JWTs and fingerprints in the auth docs). 17 unscored vulnerability groups in go.mod: 14 in the Go standard library (these depend on which Go version builds it), 2 in x/net, 1 in x/crypto. govulncheck failed (the repo needs a newer Go than the scanner had), so reachability is not confirmed. No hidden characters, no pattern hits.
- **Cost:** Needs a paid service — The software is free (MIT). Hosting it needs a server and bandwidth that grow with the number of listeners (our batch 2 cost table).
- **Free alternative:** No free hosting option found. The software alternative is owncast (https://github.com/owncast/owncast, MIT), which also needs a server. For small huddles our toolkit names the browser's own peer-to-peer audio, but some connections need a relay server, which costs money.

### [miroslavpejic85/mirotalkbro](https://github.com/miroslavpejic85/mirotalkbro)
- Repo · **Our verdict:** Don't use
- Self-hosted WebRTC live broadcasting: one broadcaster sends video, audio or screen to many viewers in a room.
- **Safety:** Do not use — Batch 2 says 'skip for now' (heavier stack, AGPL, shipped key); recorded as Don't use. If ever used: replace the key and self-host every third-party script.
- **Security scan:** Issues found — gitleaks 3 hits: app/ssl/key.pem is a committed private key that server.js loads; the other two are a default token in .env.template and fake ICE values in bundled mediasoup-client.js (false positive). osv 0 groups across 297 packages. Pages load scripts from jsDelivr, some unpinned (emoji-mart@latest, axios), and MediaPipe from Google Storage.
- **Cost:** Free core, paid parts — Software is free; a server and bandwidth are needed. The README sells a non-AGPL licence on CodeCanyon. Sentry and ngrok ship as dependencies but are off by default in .env.template.
- **Free alternative:** owncast (https://github.com/owncast/owncast), MIT, our toolkit's choice; it still needs a server.

### [mynaparrot/plugNmeet-server](https://github.com/mynaparrot/plugNmeet-server)
- Repo · **Our verdict:** Don't use
- Go backend for a self-hosted web conferencing system built on LiveKit, with whiteboard, polls, breakout rooms, recording and optional AI features.
- **Safety:** Do not use — Batch 2 says 'skip for now' (heavier stack); recorded as Don't use. If revisited, AI meeting features must stay off: they send men's speech offshore.
- **Security scan:** Issues found — gitleaks 13 hits, all published demo values in *_sample.yaml and nats_server_sample.conf (LiveKit key and secret, NATS nkeys); not leaked secrets, but they must be replaced on any deployment. osv 3 unscored groups in golang.org/x/net and golang.org/x/crypto, shipped server dependencies.
- **Cost:** Free core, paid parts — Server is free; hosting LiveKit, Redis and NATS costs money, and AI features need cloud accounts (Azure, Gemini, OpenAI in config_sample.yaml; prices not stated).
- **Free alternative:** owncast (https://github.com/owncast/owncast), MIT, our toolkit's choice for gatherings; it still needs a server.

### [owncast/owncast](https://github.com/owncast/owncast)
- Repo · **Our verdict:** Consider (needs operator decision)
- Self-hosted, single-broadcaster live video streaming and chat server, compatible with OBS and other RTMP software, with optional fediverse links.
- **Safety:** Use with conditions — Our toolkit names it for gatherings, pending a §12 decision. Conditions: audio-first and low bitrate, keep directory and federation off, run a released version and re-scan it.
- **Security scan:** Issues found — gitleaks 11 hits in test scripts: 10 are localhost admin test logins; 1 is the project's own Cypress Cloud record key in test/automated/browser/run.sh. osv 408 groups (8 critical, 175 high) across go.mod (incl. Go 1.26.2 stdlib), web and test lockfiles; counts cover the toolchain. 8 files have hidden characters: emoji joiners in docs and tests, bidi marks in built JS bundles (not individually inspected).
- **Cost:** Free core, paid parts — Software is free; a server and bandwidth for every viewer cost money.
- **Free alternative:** none found for the server and bandwidth cost; mediamtx (https://github.com/bluenviron/mediamtx, MIT) is the other free software our docs name.

## Frontend, PWA and offline (2)

### [google/zopfli](https://github.com/google/zopfli)
- Repo · **Our verdict:** Not assessed
- C library that makes very small deflate, gzip and zlib files, plus ZopfliPNG, a command-line PNG optimiser.
- **Safety:** Use with conditions — Only as an offline build step on our own machine or CI, never in the app. ZopfliPNG removes PNG metadata chunks, so check images visually after (its README says so). Adding it is a new dependency needing §12.3 approval.
- **Security scan:** Not fully scanned — Batch 2 checked top-level files and licence only (commit df1517d, 30 Sept 2026). No secrets, vulnerability or code scan was run.
- **Cost:** Free — No licence fee; build-time CPU only.
- **Free alternative:** already free

### [pubkey/rxdb](https://github.com/pubkey/rxdb)
- Repo · **Our verdict:** Consider (needs operator decision)
- Local-first, reactive NoSQL database for JavaScript apps, with storage plugins (IndexedDB, OPFS and others) and replication.
- **Safety:** Use with conditions — Only if our own offline sync proves too weak, at a pinned and re-scanned version. Docs site loads Google tag scripts; I found no call home in the library source, but did not read every file.
- **Security scan:** Issues found — 6 secrets hits are docs, example or test values (Algolia docs-search key, IndexNow key, an example app's JWT signing secret and token, a Supabase test token, a doc placeholder password). Vulnerability groups (9 high, 12 medium) are all in the example apps' Flutter and Tauri lockfiles, not core. 8 files hold zero-width or direction characters (emoji joiners, zero-width spaces, one left-to-right mark), all benign. Counts cover the whole toolchain.
- **Cost:** Free core, paid parts — Premium plugins are bought (README: "Buy access to the premium plugins"); price not checked.
- **Free alternative:** Our own offline store, or rxdb's free Dexie storage: https://github.com/pubkey/rxdb/blob/master/docs-src/docs/rx-storage-dexie.md

## Token usage and context control (2)

### [volcengine/OpenViking](https://github.com/volcengine/OpenViking)
- Repo · **Our verdict:** Don't use
- A 'context database' for AI agents. It stores knowledge, memories and skills as a browsable virtual filesystem (viking://), with layered summaries so agents can skim before reading in full.
- **Safety:** Do not use — An agent memory store would capture MCSA session content. The hosted service would send it offshore (POPIA s72). It also adds an AGPL server with no clear MCSA job.
- **Security scan:** Issues found — The 78 secrets hits are doc curl examples, placeholder keys in an example guide, and deliberate fake AWS and Stripe keys in its privacy-filter tests: fixtures, not leaks. Vulnerability groups: 32 critical, 279 high, 286 medium, 42 low, 106 unscored, across many lockfiles including examples. 8 files have hidden characters, all benign (byte-order marks and emoji sequences in a test); the .meta summary says 0. The install script is curl | bash.
- **Cost:** Free core, paid parts — The software is free. It needs a model provider (Volcengine, OpenAI, Kimi, GLM or local Ollama, per the README). The README says the hosted service's first 50 files are free.
- **Free alternative:** Local Ollama as the model provider (https://ollama.com); for MCSA's context-packing needs, repomix (https://github.com/yamadashy/repomix), already in our toolkit

### [yamadashy/repomix](https://github.com/yamadashy/repomix)
- Repo · **Our verdict:** Adopted
- A command-line tool that packs a whole codebase into one AI-friendly file (XML, Markdown or plain text) so an AI can review the full system at once.
- **Safety:** Use with conditions — Use the local CLI only, never the website; exclude .env files and secrets in config; never run it on real user data.
- **Security scan:** Issues found — 9 gitleaks hits, all test fixtures or doc examples (tests/core/security/*.test.ts and the Vietnamese website security page), not real keys. 0 hidden-Unicode files. OSV: 5 high, 13 medium, 1 low groups across five lockfiles, including the website and browser extension.
- **Cost:** Free — Free CLI; nothing paid found in the repo.
- **Free alternative:** already free
