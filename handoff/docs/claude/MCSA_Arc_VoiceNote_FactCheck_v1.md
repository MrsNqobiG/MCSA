# Fact-check, audit and lessons: "Architecting Modern Banking on Arc Network" (voice note, 2 Oct 2026)

**What it is:** a two-voice "Deep Dive" audio of about 59 minutes (3,530 s) about building a bank on Circle's Arc network. The operator shared it as the inspiration for the APS question.

**How I checked it:**
- I transcribed it **locally in the cloud workspace** with Whisper (`small.en`, open source, no third-party API), producing 1,004 timestamped lines.
- I checked every material claim against **primary sources**: Arc's docs, the APS whitepaper, Circle's 16 Sept press release and Chainstack's Arc docs. Reputable secondary sources were used only where no primary source was available.

## Limitations first
- **The transcript is machine-made.** Expect name errors: "ARK" for Arc, "CERTIC" for CertiK, "URC" for EURC, "CCTV" for CCTP, "coin portal" (probably Coin Bureau). I quote it as transcribed.
- **The audio appears AI-generated** (a "Deep Dive" two-host format). That's my judgment from the style; it doesn't say so.
- I checked **28 claims**, not every sentence. Claims marked ❓ aren't false; I just couldn't confirm them from a primary source this session.
- **Nothing here is investment advice.** MCSA is not building on Arc; this is about learning security and architecture lessons.

## Verdict
**Mostly right on the big picture, wrong or invented on several security-relevant details.** It is accurate about:
- the architecture (Malachite/Tendermint BFT, Reth, USDC gas, EWMA fees);
- the RPC quirks (chain IDs, no pending mempool, archive billing);
- the launch facts (16 Sept 2026, 11 validators, 100+ apps, about $74B USDC);
- the presale ($222M, 10B supply, 60/25/15 split).

It **invents or overstates** exactly the parts a security architect would rely on:
- regulator "viewing keys and selective disclosure" for APS;
- a "CertiK security audit" warning about irreversibility;
- SLH-DSA signatures and Intel SGX;
- fees converted to ARC through an AMM and burned, presented as live;
- privacy described as protecting data "today".

**The lesson:** never cite an AI-generated summary in a grant, competition or security document without checking the primary source. That's already the project rule, and this voice note shows why.

## Claim-by-claim (✅ verified · ⚠️ partly or misleading · ❌ contradicted by the source · ❓ unverified)

| # | Claim in the voice note | Verdict | What the source says |
|---|---|---|---|
| 1 | Arc is Circle's standalone layer-1, the "economic OS for the internet" | ✅ | Circle press release, 16 Sept 2026: "Economic OS for the Internet" |
| 2 | Consensus engine "Malachite", Tendermint-derived BFT, 2/3 supermajority | ✅ | Arc docs: "Malachite, a high-performance implementation of the Tendermint BFT protocol"; ">2/3 of validators" |
| 3 | Finality under 350 ms, "confirmed by the CertiK security audit" | ⚠️ | The figure is right: CertiK's piece says "Finality below 350 milliseconds" in a 20-validator benchmark. But it's a **blog post** ("Ecosystem Analysis"), **not an audit**. Arc's own docs say "under one second" |
| 4 | "CertiK security audits highlight [irreversibility] as a paramount operational risk" | ❌ | The CertiK piece "does not highlight specific security risks or irreversibility concerns". The **point itself is sound engineering** (see lesson 1), but the attribution is invented |
| 5 | Execution client Reth, 100% EVM-compatible | ⚠️ | Reth confirmed. But Arc docs list "**Arc-specific deviations**", e.g. **USDC uses 18 decimals for gas, not 6**. The voice note never mentions this, and it's a real breakage risk |
| 6 | Uniswap and Aave ported "on day one" | ❓ | Not confirmed in a primary source checked |
| 7 | USDC is the native gas token | ✅ | Arc docs |
| 8 | EWMA fee smoothing instead of EIP-1559's per-block jumps | ✅ | Arc docs: "an exponentially weighted moving average (EWMA) of block utilization"; target "~$0.001 per ERC-20 transfer" |
| 9 | Fees are converted to ARC through an AMM, partly burned and paid to validators (stated as how it works) | ❌ (as current) | Arc docs: "Arc **doesn't burn** the base fee. Both the base fee and the priority fee are credited to the block's beneficiary". A protocol-level conversion is only a whitepaper **proposal** (Datawallet) |
| 10 | StableFX: Circle issues USDC, EURC, JPYC and BRLA; USDC is burned and JPYC minted at an oracle rate | ⚠️ / ❌ | StableFX is live (Circle). Natively it covers USDC and EURC, and JPYC, MXNB and BRLA are tokens being onboarded, **not issued by Circle** (Datawallet). The burn-and-mint mechanics weren't confirmed |
| 11 | Chain ID: mainnet 5042, testnet 5042002 | ✅ | Chainstack Arc docs |
| 12 | `eth_newPendingTransactionFilter` returns −32001 "Pending transaction filters are not allowed"; pending block returns null | ✅ | Chainstack Arc docs (verbatim) |
| 13 | Archive billing from 127 blocks, about 45–60 s | ⚠️ | 127 blocks confirmed (Chainstack). Blocks are **about 0.5 s**, so that's about 63 s. The voice note conflates finality (<350 ms) with block time |
| 14 | Protocol-level blocklist; "decentralised" list "syncing with OFAC"; transfers revert even if gas is paid | ⚠️ | Arc docs: blocklisted transactions "consume gas **without producing a receipt**". "Decentralised" and "syncs with OFAC" weren't confirmed; the validator set is permissioned |
| 15 | EIP-155 replay protection enforced; unsigned-chain-ID transactions silently dropped | ❓ | Not in Chainstack's Arc docs; not confirmed |
| 16 | APS is an opt-in confidential environment: encrypt to the APS public key and send to a precompile | ✅ | Arc docs: "encrypt a standard EVM transaction using the APS network public key and send the ciphertext as calldata to an Arc precompile" |
| 17 | APS runs in "Intel SGX or AWS Nitro" enclaves | ⚠️ | The whitepaper specifies **AWS Nitro Enclaves**. SGX isn't mentioned |
| 18 | Default-deny contract isolation, with private and public state roots committed per block | ✅ | Arc docs ("default-deny contract isolation"); the whitepaper (BFT certifies the encrypted state root) |
| 19 | **Banks hold "viewing keys" and give regulators "selective disclosure" proofs** | ❌ | Arc docs: viewing keys and selective disclosure are **not described**. The whitepaper has **no native selective-disclosure mechanism**, only authenticated queries (`ethCallAuthorized`) and contract-level policies |
| 20 | Crypto stack: X-Wing KEM, ML-KEM-768, AES-256-GCM-SIV, **SLH-DSA** | ⚠️ | X-Wing, ML-KEM-768 and AES-256-GCM-SIV confirmed (docs and whitepaper). **SLH-DSA isn't mentioned**. The whitepaper says enclave attestation is still **classical-only** |
| 21 | APS secures banks' data "not just today, but decades into the future" | ❌ (as present tense) | Arc docs: "Privacy features are on the roadmap and **not yet available**". Circle (16 Sept): APS is "in development for network-wide release". The whitepaper also excludes side channels |
| 22 | "RSA or elliptic-curve cryptography … relies on … factoring … primes" | ⚠️ | True for RSA. Elliptic-curve crypto relies on the **discrete-logarithm** problem. Both are broken by Shor's algorithm *(well known; not fetched)* |
| 23 | Agent Stack, Agent Wallets with policy limits, nanopayments through Gateway, x402, AgentVM | ✅ / ⚠️ | Circle: Agent Stack launched May 2026; AgentVM "in development". x402 is **Coinbase's protocol**; Arc supports it (Datawallet) |
| 24 | "USDC settles **98.8%** of all agent-driven transaction volume" | ❌ (figure) | Sources measure **x402 only**: 99.3% (crypto.news) or ">99.99%" over 90 days, mostly on Base (Crypto Briefing). No source found for 98.8% or for "all agent-driven volume" |
| 25 | ARC token: 10B supply; 60% ecosystem, 25% Circle, 15% reserve; $222M presale (a16z, BlackRock, Apollo) | ✅ | Cointelegraph (11 May 2026): a16z-led $222M at $3B FDV; 10B, 60/25/15. Circle (16 Sept): genesis mint done, "**not a commitment to publicly launch ARC**" |
| 26 | Proof-of-authority with 11 institutions now; "permissionless" proof of stake by 2027; 2–3% inflation; "inflation neutrality" | ⚠️ / ❓ | 11 founding validators confirmed (Circle: BlackRock, DTCC, Galaxy, ICE, Mastercard, MoneyGram, SBI, Standard Chartered, Sumitomo, Visa, Worldpay). Circle: proof of stake "planned for 2027". Datawallet says "**permissioned** proof of stake". 2–3% inflation and "inflation neutrality" not confirmed |
| 27 | Mainnet launch: 100+ apps; 400,000 transactions a day; $74B USDC | ✅ / ❓ | 100+ builders and apps (Circle). USDC ≈ $74.22B on 14 Sept (CertiK). **400,000 a day not found** |
| 28 | GENIUS Act passed in 2025; CLARITY Act stalled "hours before" launch | ✅ | GENIUS signed **18 July 2025** (Wikipedia). The Senate rejected CLARITY on **15 Sept 2026**, the day before launch (Yahoo Finance) |

**Scorecard (28 claims):** 10 ✅ · 9 ⚠️ · 6 ❌ · 3 ❓. Rows with mixed parts are counted once, by their worst part, in the order ❌ > ⚠️ > ❓ > ✅. **The ❌ items cluster in security and privacy.**

---

## What MCSA learns from it (beyond the nine APS lessons in `MCSA_APS_Security_Lessons_v1.md`)

| # | Idea from the voice note | How it applies to MCSA | Action |
|---|---|---|---|
| 1 | **Irreversibility moves risk to before the action.** Instant finality turns settlement risk into operational risk, so controls must come first (the voice note's point; the attribution was wrong but the logic holds) | Our irreversible actions: **destroying a man's key** (crypto-shredding, APS lesson L2), **sending a message or notification to a man**, **deploying crisis-path code** | Two-person approval plus a waiting period for key destruction; crisis-path changes gated by tests and review; no "undo" assumptions |
| 2 | **Predictable costs.** Dollar-denominated gas plus smoothing makes fees a budgetable operating cost | Our new AI features (transcripts, summaries, admin AI) add **per-use costs** | Hard monthly spend caps and rate limits per AI feature; alerts at 50/80/100%; never let AI cost spikes touch the crisis path |
| 3 | **No public waiting room.** A private mempool removes the signal predators watch | A man's **"pending" help request** must not be visible anywhere: not on the lock screen, not in notification previews, not in shared-phone views | Already partly designed (no content on the lock screen). Add a test so no notification reveals a pending crisis state |
| 4 | **Enforce rules at the base layer**, not in every app: the blocklist sits in the protocol | Safety rules should be enforced **once, centrally**: consent checks, safe-messaging filters, crisis numbers from one file | We already do this for store isolation and crisis numbers. Extend it to consent checks in one middleware layer, with an audit test |
| 5 | **Don't query the live system for history;** stream to your own store | We already keep a **separate, de-identified analytics store** | Validation of our design; keep analytics off the live clinical store |
| 6 | **Bind every signature to its network** (chain ID, replay protection); test settings must never reach production | Our `CLINICAL_RULES_MODE=enforce` and the mandatory `AGE_POLICY` already refuse unsafe settings | Add **separate keys per environment** and audience-bound session tokens, so a test or demo token can never work in production |
| 7 | **Impersonation is the main attack in a hyped launch:** fake portals, fake endpoints, fake airdrops | Vulnerable men are the target: **fake "MCSA" WhatsApp numbers, fake counsellors, look-alike links**, especially around the **launch podcast and event** | Publish one official list of channels; "we will never ask for…" notices; domain monitoring; phishing-resistant passkeys for staff (already in B9) |
| 8 | **Policy-limited agents:** agent wallets with spend caps, allow-lists and logged decisions (AgentVM idea) | Our AI helpers (practice assistant, moderator AI, grootman AI) | Allow-listed actions only, rate caps, human sign-off on every output (already decided), and **logged input/output hashes** for audit, without content |
| 9 | **Single-issuer dependency** is the existential risk (Circle controls gas, bridge and FX) | Our single points of failure: **one host (Fly.io), one builder, one AI provider, one founder's key** | Backup host; weekly tested data export; second AI provider path; 2-of-3 recovery key (APS lesson L5) |
| 10 | **Honesty about centralisation** ("consortium database wearing blockchain aesthetics") | Judges punish overclaiming. Don't call MCSA "decentralised", "AI-powered triage" or "quantum-proof" | Keep claims at evidence level: TRL 4, "designed to", "human-decided" |

## Corrections to my own APS doc
- **Mainnet is live** (16 Sept 2026), but **APS is still in development** (Circle, Arc docs). The doc's limitation stands, now with Circle's own words.
- **Organisation:** Circle's press release confirms Arc is Circle's. Replace "the whitepaper gives no organisation".

## Sources
- Circle press release (16 Sept 2026): https://www.circle.com/pressroom/circle-launches-arc-mainnet-an-economic-operating-system-for-the-internet
- Arc docs: system overview https://docs.arc.io/arc/concepts/system-overview · stable fee design https://docs.arc.io/arc/concepts/stable-fee-design · opt-in privacy https://docs.arc.io/arc/concepts/opt-in-privacy
- APS whitepaper (8 Jun 2026): https://6778953.fs1.hubspotusercontent-na1.net/hubfs/6778953/PDFs/Whitepapers/Arc_Privacy_Sector%20(5).pdf
- Chainstack Arc methods: https://docs.chainstack.com/docs/arc-methods
- CertiK blog: https://www.certik.com/blog/circle-arc-mainnet-usdc-native-settlement
- Cointelegraph, presale: https://cointelegraph.com/news/circle-raise-222-million-arc-token-presale-3-billion
- Datawallet, Arc explained: https://www.datawallet.com/crypto/arc-chain-explained
- Crypto Briefing, x402 share: https://cryptobriefing.com/usdc-dominates-agentic-transfer-volume-x402/
- crypto.news, x402 99.3%: https://crypto.news/usdc-powers-99-3-percent-of-x402-ai-agent-payments/
- Yahoo Finance, CLARITY and Arc: https://finance.yahoo.com/markets/crypto/articles/circle-launches-arc-blackrock-visa-163904880.html
- GENIUS Act: https://en.wikipedia.org/wiki/GENIUS_Act
- Transcript: `Arc_voice_note_transcript.txt` (local Whisper `small.en`, 1,004 lines)
