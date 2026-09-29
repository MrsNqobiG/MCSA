<!-- Received from the operator in session, 30 Sep 2026. Precedence: an operator message (CLAUDE.md §1 item 1), as the other operator/ addenda. Filed verbatim. The build's gap analysis against it: docs/benchmarks/gap-report.md. -->

# MCSA state-of-the-art benchmark register (v1.1, 29 Sept 2026: adds §11, staff roles)
*What "state of the art" means for MCSA, domain by domain. This register is the yardstick for audit units U15–U22 and for every future build instruction.*

## Limitations first
- **"Silicon Valley Sept 2026" is not itself a standard.** This register replaces it with named, dated, citable standards.
- **How the entries were checked:**
  - Gathered 29 Sept by three independent research agents from fetched pages (mostly primary sources).
  - Then a sample was re-checked by me: WebAuthn L3 status, PostgreSQL versions, WCAG 3 status, and the SA AI policy withdrawal. **All 4 matched.**
  - The rest are labelled "agent-verified". Items marked **NOT CONFIRMED** are not facts yet.
- **Operator rule (29 Sept):** where optimal, every technology is adapted to **low- or no-data and low-storage** use. Where "newest" and "works on a cheap phone" conflict, the phone wins. Newer features are added only on top, never as the only path. The help path must always work on the oldest supported device.

---

## 1. UI
| Benchmark | Current status | What it means for MCSA |
|---|---|---|
| **W3C Design Tokens Format Module 2025.10** | "First stable version", Final Community Group Report, 28 Oct 2025. *Not a W3C Standard.* designtokens.org/tr/2025.10 | Move `tokens.json` to this format: one source for colour, type, spacing and motion, supporting themes and modern colour spaces (Oklch) |
| **Material 3 Expressive** (Google) | Announced 13 May 2025: spring motion, shape-morphing, dynamic colour, "subtle blurring" in the notification shade only | Take the motion and shape ideas. They're GPU-light if done with transforms. **Heavy blur is not needed** |
| **Apple Liquid Glass** | Announced 9 June 2025 (iOS 26). Translucent, "reflects and refracts" | **Conflicts with a locked decision** (no backdrop blur, flat tonal depth) and is costly on low-end GPUs. Its accessibility modes (Reduce Transparency, Increase Contrast, Reduce Motion) are worth copying. **Recommendation: don't copy the glass** |
| **`prefers-reduced-motion`** | Baseline Widely available since Jan 2020 (MDN) | Every animation respects it; WCAG 2.2 SC 2.3.3 |

## 2. UX and performance
| Benchmark | Current status | What it means for MCSA |
|---|---|---|
| **Core Web Vitals** | "Good" at the 75th percentile: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. INP replaced FID on 12 Mar 2024 (web.dev) | Measure on a **low-end device profile and a slow network**, not a laptop |
| **Web Platform Baseline** | Widely available = at least 2.5 years across the core browsers (MDN, 27 Aug 2026) | Readiness test for every web technology (U22) |
| **ISO 9241-11:2018** | Usability = effectiveness, efficiency and satisfaction in context; confirmed 2023 | How U30 frames usability testing |
| **System Usability Scale** | 10 items scored 0–100; average across 500 studies is 68 (MeasuringU, secondary source) | Score for real-user tests (U30) |

## 3. Accessibility
| Benchmark | Current status | What it means for MCSA |
|---|---|---|
| **WCAG 2.2** | W3C Recommendation; first published 5 Oct 2023; current dated version 12 Dec 2024 | **Target: AA everywhere, AAA where feasible** (e.g. 2.3.3). Tap targets ≥ 24×24 CSS px (SC 2.5.8) |
| **WCAG 3.0** | **Working Draft**, latest 10 Sept 2026 (verified). "Inappropriate to cite … as other than a work in progress" | Watch it; don't certify against it |
| **EN 301 549 V4.1.1 (2026-09)** | Harmonised European Standard; references WCAG 2.2 | Best international procurement-grade benchmark |
| **W3C "Making Content Usable" (cognitive accessibility)** | Working Group Note, 29 Apr 2021 | Clear content, no reliance on memory, help, personalisation |
| **WAI-ARIA 1.2** + APG | Recommendation 6 June 2023 (1.3 still a draft) | Screen-reader semantics |
| **W3C WAI "Input" guidance** | Updated 25 June 2024 | Everything works with a keyboard or switch; visible label = name in code, for voice control; large targets; enough time |
| **South African Sign Language** | Constitution Eighteenth Amendment Act 3 of 2023 adds SASL to s6(1); assent 19 July 2023. **Commencement date NOT CONFIRMED** | Deaf users: text-first help, captions and transcripts; SASL video for key content |
| **SA digital-accessibility law** | No SA digital-specific law or SANS standard found. The GCIS government-site guideline asks for WCAG 2.2 Level A (government only). PEPUDA s9(c) requires reasonable accommodation generally | MCSA goes further than any SA requirement |

## 4. Functionality, safety and clinical
| Benchmark | Current status | What it means for MCSA |
|---|---|---|
| **ISO/IEC 25010:2023** | 9 quality characteristics, including Safety | Completeness check for the audit (plan v3) |
| **IEC 62304** | Ed 1.1 (2006 + Amd 1 2015) is current. **Ed 2 reportedly due 2027 and widening to health software** (secondary source) | Lifecycle rigour for crisis-path software |
| **ISO 14971:2019** | Current; confirmed 7 Mar 2025 | Risk-management method for the U16 hazard log |
| **IEC 82304-1:2016** | Under systematic review since 15 Jul 2026 | Health-software product safety |
| **NHS DCB0129 / DCB0160** | v4.2 and v3.2 (2018); under national review | UK benchmark for clinical risk management: a model to copy |
| **STPA** | STPA Handbook, Leveson and Thomas, 2018 | State-of-the-art hazard analysis for human-in-the-loop systems (the crisis path) |
| **SAHPRA MD08-2025/2026** | "Regulatory Requirements of AI/ML Enabled Medical Devices", 26 Sept 2025 | If any AI feature meets the medical-device definition, it needs SAHPRA authorisation. Keep AI to accessibility and off diagnosis and triage |
| **Safe messaging** | WHO media resource Update 2023; #chatsafe 2nd ed. 2023 (written for youth); Samaritans online guidelines Aug 2020 (for platforms) | Samaritans fits a community platform best; U19 content policy |

## 5. AI governance
| Benchmark | Current status | What it means for MCSA |
|---|---|---|
| **NIST AI RMF 1.0** (Jan 2023, under revision) + **AI 600-1** Generative AI Profile (26 Jul 2024) | Current | Risk framework for any AI feature |
| **ISO/IEC 42001:2023** | AI management system | Certification-grade governance |
| **OWASP GenAI LLM Top 10 2026** | Published 3 Aug 2026; **its entries NOT CONFIRMED** | Security of any LLM feature |
| **EU AI Act** | Article 50 transparency rules apply from 2 Aug 2026; Annex III high-risk rules from 2 Dec 2027 (AI Omnibus) | Benchmark only; not binding in SA |
| **SA national AI policy** | **None in force.** The draft was withdrawn 26 Apr 2026 over fictitious citations (verified, SAnews) | **Don't cite an SA AI policy in funding documents** |

## 6. DevOps
| Benchmark | Current status | What it means for MCSA |
|---|---|---|
| **DORA metrics** | Five metrics (5 Jan 2026): change lead time, deployment frequency, failed-deployment recovery time, change fail rate, deployment rework rate | Measure from CI |
| **SLSA v1.2** | 24 Nov 2025; adds a Source track | Build and source integrity |
| **SBOM** | CycloneDX 1.7 (Oct 2025) or SPDX 3.0.1 | Generate one on every build |
| **OpenSSF Scorecard** | 20 checks (pinned dependencies, token permissions, dangerous workflow…) | Also answers the CI-trust question in U15 |
| **OpenTelemetry** | Traces and metrics stable in JS; browser instrumentation experimental | Server-side observability |

## 7. Cybersecurity
| Benchmark | Current status | What it means for MCSA |
|---|---|---|
| **OWASP ASVS 5.0.0** | "Latest stable" (date NOT CONFIRMED) | **Target: Level 2**, as the verification checklist |
| **OWASP Top 10:2025** | Current edition; A03 is "Software Supply Chain Failures" | Minimum coverage |
| **NIST CSF 2.0** | 26 Feb 2024; Govern, Identify, Protect, Detect, Respond, Recover | Organisation-level frame |
| **WebAuthn Level 3** | **W3C Recommendation, 25 Aug 2026** (verified) | **Passkeys**: phishing-resistant sign-in with no password to remember. A strong option for low-literacy users; the fallback path must be kept |
| **NIST SP 800-63-4** | Final, 31 Jul 2025 | Identity and authentication assurance, e.g. for the consultation ID flow |

## 8. Data cleaning and quality
| Benchmark | Current status | What it means for MCSA |
|---|---|---|
| **ISO/IEC 25012:2008** | Data quality model; confirmed 2025. 15 characteristics (full list NOT CONFIRMED) | Quality rules for the directory, crisis lines and seed data |
| **ISO 8000-1:2022** | Data quality overview | Principles |
| **DAMA NL dimensions** (2020) | 12 common: accuracy, completeness, consistency, currency, integrity, timeliness, validity, uniqueness, accessibility, availability, confidentiality, metadata compliance | Checks built into the directory verification cadence |

## 9. Data storage
| Benchmark | Current status | What it means for MCSA |
|---|---|---|
| **PostgreSQL** | **18 is current** (18.6; released 25 Sept 2025). The build uses **16**, supported to 9 Nov 2028 (verified) | Upgrade to 18 is available, not urgent. Stay on the latest 16.x minor meanwhile (workspace has 16.13; latest is 16.15) |
| **Backups** | Postgres 18 docs: dump, file-system backup, continuous archiving with point-in-time recovery | Use PITR plus restore tests (U18) |
| **NIST SP 800-88 Rev 2** | Media sanitisation, Sept 2025 | Standard for deleting data (right to erasure; hosting exit) |
| **POPIA s19** | Appropriate, reasonable technical and organisational measures; identify risks; maintain, verify and update safeguards (quoted from popia.co.za, a secondary compilation) | The legal floor that everything above satisfies |

---

## 10. Offline, low-data and low-storage: the technology
**Answer to the operator's question: yes.** The core offline technologies are all **Baseline "Widely available"** (MDN, fetched 29 Sept 2026), so they work on the cheap phones, not just new ones.

**Works everywhere (build on these):**
| Technology | Baseline | What it gives a man with no data or little storage |
|---|---|---|
| Service Worker + Cache API | Widely, since Apr 2018 | The app shell and help card open with no signal. Already built (game day proved the card survives the server being dead) |
| IndexedDB | Widely, since Jul 2015 | Posts, lessons and drafts stored on the phone and readable offline |
| Origin Private File System | Widely, since Mar 2023 | Fast local file storage, e.g. downloaded course audio |
| `navigator.storage.persist()` | Widely, since Dec 2021 | Asks the browser not to delete our data when the phone is full. MDN: persistent data "is only evicted … if the user chooses to" |
| `navigator.storage.estimate()` | Widely, since Sept 2023 | Shows the man how much space MCSA uses, and lets him choose what to keep |
| Compression Streams | Widely, since May 2023 | Built-in gzip, so smaller data with no extra library |
| Navigation Preload | Widely, since Apr 2022 | Faster first load through the service worker |
| Push API | Widely, since Mar 2023; iOS only when added to the home screen (16.4+) | Notifications without keeping the app open. Huawei behaviour **NOT CONFIRMED** |
| WebAssembly | Widely, since Oct 2017 | On-device processing where needed |

**Doesn't work everywhere (use only as an extra):**
- **Background Sync, Periodic Background Sync, Background Fetch, Network Information/`saveData`, Save-Data, Speculation Rules:** all "Limited availability", with no Firefox or Safari support.
- **Storage Buckets:** Chromium only, not a standard.
- **`prefers-reduced-data`:** "not supported by any user agent".
- **So the state-of-the-art pattern is an in-app "Data saver" switch the man controls,** not reliance on these signals.

**Local-first sync (the state-of-the-art architecture).** The Ink & Switch "Local-first software" essay:
- describes apps that work fully offline and sync later;
- names **CRDTs** as the enabling data structure.

This is an option for posts and drafts. It is **not** for the crisis path, which must never pretend a help request was sent.

**Risks the build must handle:**
1. **Browsers can delete stored data when the phone is full.** They use least-recently-used eviction, and they delete all of a site's data at once unless `persist()` was granted. Chrome and Safari decide `persist()` automatically, based on how the user has used the site.
2. **Safari deletes data created by scripts after 7 days** without user interaction when tracking prevention is on (MDN). An iPhone user who doesn't open MCSA for a week could lose offline content. The help card must also exist as a **phone-number fallback that needs no app**, e.g. a saved contact.
3. **Safety rule (new, B-judgment):** a help request made offline is **never shown as sent**. The screen says "Not sent: no connection", and shows the numbers. A phone call needs network signal, not mobile data. What each line costs from a prepaid phone is **NOT CONFIRMED** and is checked in U27. Queued non-crisis writes are sent when the app next opens online. They don't rely on Background Sync, which Safari and Firefox lack.

**Low-storage and low-data design rules (B-judgment, built on the above):**
- Text first.
- Media only on request, with its size shown before download.
- AVIF images with a fallback (AVIF supported from Chrome 85 and Safari 16.1; Baseline status NOT CONFIRMED).
- Lessons downloadable one at a time.
- A storage screen showing each category's size, with a delete button.
- Everything cached has a size budget.

---

## 11. Staff roles: healthcare professionals, moderators, grootmen, back office
**Limitations:**
- Gathered by a research agent on 29 Sept. I re-checked two claims myself (WebRTC status; the Google SRE on-call figures) and **both matched**.
- Most staff-practice standards found are **US, UK or international**. I found **no SA-specific standard** for moderator well-being, peer mentoring or AI scribes.
- "The build has" statements are checked against the frozen code (`src/lib/server/authz.ts`, `src/routes`).

**What the build has today (A, checked in code):**
- **Four roles only:** `member`, `expert`, `moderator`, `admin` (`authz.ts:13`).
- **No grootman role, and no CHW, social-worker or volunteer role.** Hilda's moderator types would be `moderator` accounts with no type field.
- **Staff surfaces:**
  - `/expert` (expert)
  - `/moderate` and `/review` (moderator, admin)
  - `/verify` (staff)
  - `/api/verify/credentials/[id]` (moderator, admin)
  - `/api/expert/bookings` and `/api/expert/oncall` (expert)
- **Security:**
  - Pending experts are blocked (`isStaff`).
  - Staff must enrol a second factor (TOTP via `otplib`).
  - **No passkeys.**
- **No video or audio calling code** (no `RTCPeerConnection` or `getUserMedia` in `src`).

**Rules for every staff role:**
- Staff tools meet the **same accessibility bar as the man's side**: WCAG 2.2 AA. *W3C doesn't say explicitly that WCAG covers internal tools; this is our rule, because staff may be disabled too.*
- Course and Indaba authoring tools meet **ATAG 2.0** (W3C Recommendation, 24 Sept 2015):
  - the tool itself is accessible;
  - it helps authors produce accessible content (captions, alt text, transcripts).
- **Sign-in:** passkeys (WebAuthn Level 3, Recommendation 25 Aug 2026) as the state of the art, with TOTP kept as the fallback.
- **Least privilege:** NIST SP 800-53 Rev 5 (release 5.2.0, 27 Aug 2025), AC-6, including logging every use of a privileged function. Zero-trust posture per NIST SP 800-207 (Aug 2020). The existing "justification" prompts and hash-chained audit already follow this pattern.
- **Low-data rules apply to staff too.** CHWs and grootmen are likely on the same cheap phones. Principles for Digital Development (refreshed March 2024) include "Design with people" and "Design for inclusion".

### 11a. Healthcare professionals
| Benchmark | Status | What state of the art means here |
|---|---|---|
| **HPCSA telehealth guidelines** (Booklet 10) | Revised Dec 2021 (read on a SADA mirror; whether a newer HPCSA revision exists is NOT CONFIRMED) | Express informed consent, documented; records to face-to-face standard; information encrypted; social-media platforms "not desirable" |
| **APA/ATA telemental health best practices** | March 2022 | **At the start of every session, verify and record where the patient is, and have an emergency plan.** This is essential for a mental-health video consult: if a man is in danger mid-call, the clinician must know where to send help |
| **WebRTC** | W3C Recommendation 13 Mar 2025 (verified). `RTCPeerConnection` Baseline Widely available since Sept 2017 | The standard for in-browser audio and video. Audio first; video can drop out and fall back to audio on weak signal; nothing is recorded (earlier decision) |
| **HL7 FHIR** | R5 (5.0.0) is current; R6 still in ballot | Standard format for handing a referral or record to another provider or clinic later. Not needed for the pilot |
| **Ambient AI scribes** (AI that writes the clinical note from the conversation) | NHS England guidance v2 (2026): a human must review the output; clinical-safety and data-protection assessments required; "likely would qualify as a medical device" | **Not state of the art for MCSA yet.** In SA this would raise the SAHPRA question and reopen the AI decision. Needs an operator decision |
| **Clinical on-call** | See 11d | Claim crisis tickets from the phone; clear handover; workload limits |

### 11b. Moderators (including CHWs, social workers, volunteers)
| Benchmark | Status | What state of the art means here |
|---|---|---|
| **Samaritans: "Supporting staff wellbeing"** | Undated web guidance | Shadowing and training before live work; suicide-awareness training; breaks and shorter shifts under heavy exposure; end-of-shift debriefs; access to counselling; time away from harmful content |
| **Reveal-on-demand blur** (Das, Dang & Lease, HCOMP 2020) | Research paper | Reduced "emotional impact … without sacrificing accuracy or speed" when moderators reveal content only on demand. MCSA has no photos, so apply the idea to distressing **text**: hidden until tapped, with an exposure counter per shift. *Adapting it to text is my judgment* |
| **Moderator well-being standard** | **None found** (TSPA's curriculum has no well-being chapter) | Write MCSA's own, based on Samaritans |
| **Queue design** | Existing build: two separate queues (enforcement vs distress), checked by the `two-queues` audit | Keep. Add a per-moderator exposure limit and a handover to the next moderator |

### 11c. Grootmen (peer mentors)
| Benchmark | Status | What state of the art means here |
|---|---|---|
| **MENTOR "Elements of Effective Practice" 5th ed.** | Released 13 Jan 2025; **youth-focused** | Recruitment, screening, training, matching, monitoring and closure as a full lifecycle |
| **N.A.P.S./iNAPS peer-specialist guidelines** | Oct 2019 | Peer support is voluntary, mutual and shares power; transparent; person-driven |
| **SAMHSA core competencies for peer workers** | PDF last updated Feb 2026 | Includes "helps peers to manage crises" and "links to resources" |
| **SAMHSA peer-certification model standards** | 2023 | **40–60 training hours**; code of ethics; background checks done by the hiring organisation |
| **The build** | **No grootman role exists** | Needs the full lifecycle: apply → ID and screening → training (with completion tracked) → matching → supervision → report path → ending the pairing. Low-data, phone-first |

### 11d. Back office (verifiers, admins, on-call safety, content authors)
| Benchmark | Status | What state of the art means here |
|---|---|---|
| **Google SRE: managing incidents** | SRE book | Four incident roles, one live incident document, explicit handover |
| **Google SRE: being on-call** (verified) | SRE book | "The maximum number of incidents per day is 2 per 12-hour on-call shift". Response targets "5 minutes for … highly time-critical services". For 24/7 cover from one site, "the minimum number … is eight" |
| **Least privilege and zero trust** | NIST 800-53 AC-6; 800-207 | Admins get only the powers they need; every privileged action logged and justified |
| **ATAG 2.0** | Recommendation 2015 | Content authors' tools produce accessible courses and Indaba sessions |

**What the SRE numbers mean for MCSA (my inference, for U28 staffing).** The SRE figures are for engineers keeping software running, not for clinicians handling crisis tickets. But they are the best-known published benchmark. If the same logic held, 24/7 crisis cover from one team would need **about 8 people**, with a cap on tickets per shift. That is a **cost and staffing question for the operator**, not something the code can solve.

## Sources (fetched 29 Sept 2026 unless noted)
w3.org/TR/WCAG22 · w3.org/standards/history/wcag-3.0 · etsi.org EN 301 549 V4.1.1 · w3.org/TR/coga-usable · w3.org/TR/wai-aria-1.2 · w3.org/WAI/people-use-web/tools-techniques/input · parliament.gov.za Act 3 of 2023 · gcis.gov.za website accessibility · designtokens.org/tr/2025.10 · blog.google Material 3 Expressive · apple.com newsroom Liquid Glass · developer.apple.com WWDC25 session 219 · web.dev/articles/vitals · web.dev/blog/inp-cwv-launch · developer.mozilla.org (Baseline, prefers-reduced-motion, Service Worker, Cache, IndexedDB, StorageManager, OPFS, Background Sync, Push, Compression Streams, Navigation Preload, Manifest, Network Information, Save-Data, prefers-reduced-data, Speculation Rules, View Transitions, Storage quotas and eviction) · developer.chrome.com storage-buckets · inkandswitch.com/essay/local-first · iso.org (9241-11, 14971, 82304-1, 42001, 25012, 8000-1) · webstore.iec.ch 62304 · england.nhs.uk DCB0129/0160 review · STPA Handbook (third-party copy) · sahpra.org.za MD08-2025/2026 · nist.gov AI RMF · digital-strategy.ec.europa.eu AI Act · who.int · sanews.gov.za AI policy withdrawal · paho.org WHO media resource 2023 · orygen.org.au #chatsafe · Samaritans online harms guidelines · dora.dev · slsa.dev · cyclonedx.org · spdx.dev · github.com/ossf/scorecard · opentelemetry.io · owasp.org (ASVS, Top 10 2025) · genai.owasp.org · csrc.nist.gov (CSF 2.0, SP 800-63-4, SP 800-88r2) · w3.org/TR/webauthn-3 · dama-nl.org · postgresql.org versioning and backup docs · popia.co.za s19 · measuringu.com/sus · w3.org/TR/webrtc · hl7.org/fhir/6.0.0-ballot5 · sada.co.za HPCSA Booklet 10 (Dec 2021) · americantelemed.org APA/ATA 2022 · england.nhs.uk ambient scribing guidance · samaritans.org staff wellbeing · cdn.aaai.org Das et al. 2020 · tspa.org · MENTOR 5th ed. (newswire; eric.ed.gov) · psychiatryonline.org iNAPS · samhsa.gov core competencies; library.samhsa.gov PEP23-10-01-001 · sre.google (managing incidents; being on-call) · csrc.nist.gov (SP 800-207; SP 800-53 r5) · w3.org/TR/ATAG20 · digitalprinciples.org · ncbi.nlm.nih.gov NBK541888 (WHO 2019)
