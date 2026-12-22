# MCSA TTS Provider Research (build-time audio for static app copy)

Researched 2026-09-22. Every claim below was pulled from a page fetched this session (official docs, official GitHub source, or an official pricing API), verified either by direct `curl` + text-match against the raw source, or by a WebFetch read of the live page. Where a claim rests only on a WebFetch summary (not directly grepped), that is noted. Marketing pages are labeled as such and never used as the sole source for a supported/not-supported claim.

**Use case constraints that shaped the recommendation:** audio is generated once at build time for a small, fixed set of static strings (consent screens, crisis card, onboarding) and shipped as cached files. No user content is sent at runtime. So: cost-per-character matters only in aggregate (small, one-time), quality/naturalness matters a lot (this is the voice of a mental-health app), and SA-region hosting matters only for data-residency/latency of the *build-time* API call, not runtime.

---

## Comparison table

| Provider | isiZulu | isiXhosa | Setswana | Afrikaans | SA English | SA cloud region? |
|---|---|---|---|---|---|---|
| **Azure AI Speech** | ✅ `zu-ZA-ThandoNeural` (F), `zu-ZA-ThembaNeural` (M) — Neural | ❌ not listed | ❌ not listed | ✅ `af-ZA-AdriNeural` (F), `af-ZA-WillemNeural` (M) — Neural | ✅ `en-ZA-LeahNeural` (F), `en-ZA-LukeNeural` (M) — Neural | ✅ **South Africa North** (`southafricanorth`) — Neural TTS supported there |
| **Google Cloud TTS** | ❌ not listed | ❌ not listed | ❌ not listed | ✅ `af-ZA-Standard-A` (F) — Standard only (no WaveNet/Neural2/Studio) | ❌ not listed | ❌ No africa-south1 (Johannesburg) endpoint for this API |
| **Amazon Polly** | ❌ not listed | ❌ not listed | ❌ not listed | ❌ not listed | ✅ `Ayanda` (F) — Neural + Generative engines (not Standard, not Long-Form) | ✅ **af-south-1** (Cape Town) — "full support" per 2021 AWS launch announcement (not re-verified live in 2026) |
| **Lelapa AI (Vulavula)** | 🟡 Coming Soon (not live) | 🟡 Coming Soon (not live) | ❌ Not available yet (not even announced) | 🟡 Coming Soon (not live) | 🟡 Coming Soon (as "RSA English") | N/A — no TTS product live to check region for |
| **Meta MMS (open-source)** | ❌ **no TTS checkpoint** (has ASR + LID only) | ❌ **no TTS checkpoint** (has ASR + LID only) | ❌ **no TTS checkpoint** (has LID only) | ❌ **no TTS checkpoint** (has ASR + LID only) | N/A (MMS has no "SA English" variant; global `eng` checkpoint exists) | N/A — self-hosted |
| **ElevenLabs** | ❌ not supported | ❌ not supported | ❌ not supported | ✅ Eleven v3 only (`afr`) | ❌ not listed as a distinct locale | N/A |

Legend: ✅ confirmed supported on the provider's own docs · ❌ confirmed absent from the provider's own docs (checked, not found) · 🟡 vendor-stated roadmap item, not currently usable.

---

## Provider notes

### 1. Microsoft Azure AI Speech
Source of record: Microsoft's own docs repo, raw table — https://github.com/MicrosoftDocs/azure-ai-docs/blob/main/articles/ai-services/speech-service/includes/language-support/tts.md (mirrors https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts). Verified by downloading the raw markdown and grepping every SA locale row directly — this is the most complete and reliable of the six checks.

- `af-ZA` Afrikaans (South Africa) — **Standard tier, Neural**: `af-ZA-AdriNeural` (F), `af-ZA-WillemNeural` (M)
- `zu-ZA` isiZulu (South Africa) — **Standard tier, Neural**: `zu-ZA-ThandoNeural` (F), `zu-ZA-ThembaNeural` (M)
- `en-ZA` English (South Africa) — **Standard tier, Neural**: `en-ZA-LeahNeural` (F), `en-ZA-LukeNeural` (M)
- `xh-ZA` (isiXhosa) and `tn-ZA` (Setswana): no row in the 790-line table at all.
- All four af/zu/en-ZA voices carry footnote 3: phonemes, custom lexicon, and visemes are **not** supported for these voices (SSML pronunciation overrides won't work — worth knowing if any crisis-line phone numbers or clinical terms need forced pronunciation).
- Region: South Africa North (`southafricanorth`) is in the Speech-supported region list and its Text-to-speech feature row shows Neural TTS ✅ and Batch synthesis API ✅ (source: https://github.com/MicrosoftDocs/azure-ai-docs/blob/main/articles/ai-services/speech-service/regions.md, downloaded and grepped directly).
- Pricing: pulled directly from Microsoft's own live Azure Retail Prices API (not the marketing pricing page, whose JS-rendered numbers didn't come through in this session): meter "S1 Neural Text To Speech Characters", region `southafricanorth`, **$15.00 per 1,000,000 characters**, effective 2024-02-01. Query used: `https://prices.azure.com/api/retail/prices?$filter=armRegionName eq 'southafricanorth' and contains(meterName,'Neural Text To Speech Characters')`.

**Verdict for this use case:** best coverage of the five target languages (3 of 5, all Neural quality) and the only provider with an in-country (South Africa North) region for the actual synthesis call.

### 2. Google Cloud Text-to-Speech
Source: https://cloud.google.com/text-to-speech/docs/voices — fetched raw HTML with curl and grepped for each locale code directly (not summarized).

- `af-ZA` — **one voice only**: `af-ZA-Standard-A` (Female), Standard tier (no WaveNet/Neural2/Studio/Chirp3-HD variant for this locale).
- `zu-ZA`, `xh-ZA`, `tn-ZA`, `en-ZA` — zero matches anywhere in the page.
- Pricing (https://cloud.google.com/text-to-speech/pricing, curl-verified): Standard = $4 per 1M characters (0–4M free/month); Neural2 = $16/1M; Chirp 3 HD = $30/1M; Studio = $160/1M. Since only Standard exists for af-ZA, cost here is $4/1M.
- Region: official endpoints doc (https://docs.cloud.google.com/text-to-speech/docs/endpoints) lists Global, EU/US multi-region, and specific London/Frankfurt/Amsterdam/Tokyo/Sydney/Mumbai/Singapore/Seoul endpoints — **no africa-south1 (Johannesburg) endpoint exists for this API**, despite Google Cloud having a general-purpose Johannesburg region for other services.

**Verdict:** weakest of the three majors for this language set — only Afrikaans, and at the lowest (non-neural) quality tier.

### 3. Amazon Polly
Source: https://docs.aws.amazon.com/polly/latest/dg/available-voices.html — downloaded and parsed the raw HTML table directly (not summarized).

- Only SA-relevant entry in Polly's entire voice table: `en-ZA` English (South African) → voice **Ayanda** (Female). Table columns confirmed: Generative = Yes, Long-Form = No, Neural = Yes, Standard = No.
- isiZulu, isiXhosa, Setswana, Afrikaans: zero matches in the table — not supported at all, in any voice.
- Pricing (https://aws.amazon.com/polly/pricing/, curl-verified): Standard $4/1M, Neural $16/1M, Generative $30/1M, Long-Form $100/1M (US Gov region ~20% higher). Ayanda would cost $16/1M (Neural) or $30/1M (Generative).
- Region: AWS's own 2021 launch post (https://aws.amazon.com/about-aws/whats-new/2021/09/amazon-polly-aws-africa-cape-town-region) states Polly got "full support" — both Neural and Standard engines — in af-south-1 (Cape Town) at launch, and that Ayanda was introduced there as the first SA-English neural voice. I could not find a live 2026 per-service region matrix to re-confirm this is still current; treat as **high-confidence but not freshly re-verified**.

**Verdict:** only useful for the English strings; no coverage of the four indigenous-language targets.

### 4. Lelapa AI — Vulavula
Source: https://docs.lelapa.ai/getting-started/language-support — downloaded raw HTML; the capability matrix is server-rendered (not JS-only), so this is a direct read of their own documentation table, not a marketing page.

The matrix has separate rows per capability. For the **Speech → TTS** row specifically:
- isiZulu, RSA English, Sesotho, Afrikaans, isiXhosa, Northern Sotho: marked "♲" = **Coming Soon**.
- Setswana: marked "·" = **Not Available Yet** (not even on the near-term roadmap per their own legend).
- By contrast, their Transcription (ASR) and Translation rows show isiZulu/RSA English as "✔ Production Ready" today — so the company clearly has real speech infrastructure, but TTS output specifically is not shippable yet.

**Verdict:** not usable today for this project. Worth re-checking periodically since a local vendor reaching production TTS for isiZulu/isiXhosa/Sesotho would be a strong option once live — but as of this session it is vendor-stated roadmap, not a working API.

### 5. Open-source / self-hostable

**Meta MMS (Massively Multilingual Speech), TTS component**
This is the one place a WebFetch summary was **wrong** and had to be corrected by direct verification — flagging that explicitly per the project's no-fabrication rule.

- Official language-coverage table: https://dl.fbaipublicfiles.com/mms/misc/language_coverage_mms.html (linked from Meta's own https://github.com/facebookresearch/fairseq/blob/main/examples/mms/README.md). I downloaded the HTML directly and read the ASR/TTS/LID checkmarks for each row:
  - `afr` Afrikaans: ASR ✔, **TTS blank (not supported)**, LID ✔
  - `xho` Xhosa: ASR ✔, **TTS blank**, LID ✔
  - `zul` Zulu: ASR ✔, **TTS blank**, LID ✔
  - `tsn` Setswana: ASR blank, **TTS blank**, LID ✔ only
- Cross-checked against Meta's separate, authoritative **TTS-only** language list (1,144 lines, one language per line): https://dl.fbaipublicfiles.com/mms/tts/all-tts-languages.html. I grepped this file directly for `afr`, `xho`, `zul`, `tsn` as whole words — **zero matches**. So MMS TTS genuinely has no checkpoint for any of the four target indigenous/Afrikaans languages, even though MMS's ASR and language-ID models do cover them.
- License, confirmed by direct quote from Meta's own README: *"The MMS code and model weights are released under the CC-BY-NC 4.0 license"* — **non-commercial only**, so even where a checkpoint did exist it would need Meta's explicit permission for commercial/product use.

**South African academic/government open resources**
- **SADiLaR** (https://sadilar.org/en/resources/, WebFetch read): its public resource list is corpora, spelling checkers, and a machine-translation engine — I found **no TTS voice models** listed there.
- **CSIR/NCHLT corpus** (https://sites.google.com/site/nchltspeechcorpus, WebFetch read): this is explicitly an **ASR** (speech-recognition) corpus across South Africa's 11 official languages, not TTS. Its pronunciation dictionaries are released under **CC BY 3.0** (commercial use permitted with attribution) — but that license covers the dictionaries, not synthesized speech audio.
- **NWU-MuST / Lwazi-based TTS builds** (e.g., https://github.com/NWU-MuST/ttslab2_tsn_lwazi2_build, WebFetch read): this is a real, working TTS *build recipe* (using the TTSLab toolkit) for Setswana, built from the CSIR Lwazi II corpus. The repo's own scripts are Apache-2.0/MIT, but its README states plainly that **the bundled Lwazi II speech corpus is released under a non-commercial licence** — so a voice built from it cannot be shipped in a commercial product without separate rights. I did not have time this session to individually check whether equivalent `ttslab2_<lang>_lwazi2_build` repos exist for zul/xho/afr/eng under the same NWU-MuST org (GitHub's org-repo-listing API was blocked by this session's proxy and the web listing page is blocked by robots.txt) — flagging this as **unverified, not "no"**.

**Verdict:** no commercially-usable open-source TTS checkpoint was found for isiZulu, isiXhosa, Setswana, or Afrikaans. The Lwazi/NCHLT academic route is technically real audio for real SA languages but is non-commercial-licensed as currently packaged, and would need direct licensing conversation with CSIR/SADiLaR/NWU before commercial use — that conversation, not more searching, is the next step if this route is wanted.

### 6. ElevenLabs
Source: https://elevenlabs.io/docs/overview/models — curl-fetched directly (the page is served with content inline, not purely client-rendered) and grepped.

- Only the **Eleven v3** model's language list mentions a target language, and only one: *"Afrikaans (afr)"*, in a 70+-language list.
- No mention anywhere on the page of Zulu, Xhosa, Setswana, or a distinct South African English variant (their English support is the general multi-accent English, not an `en-ZA` locale).
- Corroborating (marketing-adjacent, not docs): ElevenLabs' own X/Twitter post enumerating Eleven v3 languages (https://x.com/elevenlabsio/status/1933557207582355635) lists Afrikaans and does not list Zulu/Xhosa/Tswana — consistent with the docs page. Flagged as social-media, used only as corroboration, not as the primary source.
- Pricing (https://elevenlabs.io/pricing/api, WebFetch): usage-based, roughly $0.05–$0.10 per 1,000 characters depending on model tier (Flash/Turbo cheaper, v3/Multilingual v2 pricier), on top of monthly subscription tiers ($5–$990/mo) that include bundled character allowances.

**Verdict:** Afrikaans only; not usable for the other four languages.

---

## Bottom line for MCSA's build-time TTS

- **Only Microsoft Azure AI Speech covers three of the five target languages** (isiZulu, Afrikaans, South African English) with dedicated Neural voices, and is the only provider with an actual South African cloud region (`southafricanorth`) for the synthesis call itself.
- **No provider checked — commercial or open-source — currently has a text-to-speech voice for isiXhosa or Setswana.** Azure, Google, Polly, MMS, and ElevenLabs were all checked directly against their own supported-language documentation; none list either language for TTS. Lelapa AI has isiXhosa TTS as "Coming Soon" (not Setswana) — worth revisiting later, not usable now.
- For isiXhosa and Setswana specifically, the only real speech audio found in this session is the non-commercial-licensed Lwazi/NCHLT academic corpus route (self-built with TTSLab), which would require a licensing conversation before commercial use, and even then was only confirmed to exist (as a working build) for Setswana this session — isiXhosa was not confirmed either way.
- Recommendation for next step: build the isiZulu/Afrikaans/SA-English consent-and-crisis audio on Azure now (in-region, Neural quality, real pricing confirmed at $15/1M characters); treat isiXhosa and Setswana audio as an open item — either wait on Lelapa AI's "Coming Soon" TTS, or open a licensing conversation with SADiLaR/CSIR/NWU-MuST about the Lwazi-based builds, or fall back to professionally recorded human voice-over for just those two languages given the small, fixed set of static strings involved.

## Sources (every URL actually fetched this session)

- https://github.com/MicrosoftDocs/azure-ai-docs/blob/main/articles/ai-services/speech-service/includes/language-support/tts.md (raw, curl-verified)
- https://github.com/MicrosoftDocs/azure-ai-docs/blob/main/articles/ai-services/speech-service/regions.md (raw, curl-verified)
- https://prices.azure.com/api/retail/prices (Azure Retail Prices API, curl-verified)
- https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts
- https://cloud.google.com/text-to-speech/docs/voices (curl-verified)
- https://cloud.google.com/text-to-speech/pricing (curl-verified)
- https://docs.cloud.google.com/text-to-speech/docs/endpoints
- https://docs.aws.amazon.com/polly/latest/dg/available-voices.html (curl-verified)
- https://aws.amazon.com/polly/pricing/ (curl-verified)
- https://aws.amazon.com/about-aws/whats-new/2021/09/amazon-polly-aws-africa-cape-town-region
- https://docs.lelapa.ai/getting-started/language-support (curl-verified)
- https://github.com/facebookresearch/fairseq/blob/main/examples/mms/README.md
- https://dl.fbaipublicfiles.com/mms/misc/language_coverage_mms.html (curl-verified)
- https://dl.fbaipublicfiles.com/mms/tts/all-tts-languages.html (curl-verified)
- https://sadilar.org/en/resources/
- https://sites.google.com/site/nchltspeechcorpus
- https://github.com/NWU-MuST/ttslab2_tsn_lwazi2_build
- https://elevenlabs.io/docs/overview/models (curl-verified)
- https://elevenlabs.io/pricing/api
- https://x.com/elevenlabsio/status/1933557207582355635 (corroborating, marketing/social — not primary source)

**Confidence:** High on all ✅/❌ supported-language claims (each was directly grepped against a source file or table, not just summarized). Medium on the AWS af-south-1 "still current" claim (2021 announcement, not re-checked live) and on "no other NWU-MuST language builds exist" (that search was blocked by tooling, not resolved). Medium on Azure's exact pricing display page (numbers came from the Retail Prices API rather than the rendered marketing page, which didn't show numeric values in this session's fetch — the API is first-party and authoritative, so this is a sourcing-path caveat, not a doubt about the number itself).
