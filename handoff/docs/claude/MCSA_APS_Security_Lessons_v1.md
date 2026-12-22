# What MCSA can learn from Arc Privacy Sector (APS) for its own security (v1, 2 Oct 2026)

**Question (operator):** "Is there nothing we can learn from APS (Arc Privacy Sector) for our own security? … like Arc Network by Circle." Plus: "do research, I want a thorough, impressive answer."

## Limitations first
1. **APS is a design, not a proven product.** Arc's docs say: "Privacy features are on the roadmap and **not yet available** on Arc." Arc's mainnet went live on 16 Sept 2026, but Circle's launch release says APS is still "in development for network-wide release". Arc is Circle's network (Circle press release, 16 Sept 2026).
2. **We borrow ideas, not the blockchain.** Putting men's health data on a replicated, append-only ledger would collide with POPIA's rights to correction and deletion. Nothing here recommends a blockchain.
3. **Several provider capabilities are unverified** and marked as such:
   - post-quantum TLS on Fly.io;
   - confidential VMs or enclaves in SA cloud regions.
4. Standards cited as *(well known; not fetched)* come from my own knowledge, not a source fetched this session.
5. **Not legal advice.** POPIA points need the lawyer (budgeted in M0).
6. **Confidence:**
   - **High** on what APS says (quoted) and on what our code does (read and quoted from the snapshot, commit `0b0dd837`).
   - **Medium** on priorities and effort, which are judgment.

## What APS is (verified)
- A "confidential execution environment for Solidity contracts, running alongside the public EVM", with "default-deny contract isolation" (Arc docs).
- Private state "is encrypted, and only validators running the pEVM inside hardware enclaves can decrypt". The enclaves are AWS Nitro Enclaves (whitepaper p.3).
- It deliberately **does not use zero-knowledge proofs or multi-party computation**; it relies on hardware enclaves instead, for performance.
- Performance: 1,070 private transfers per second against a 2,800 public baseline; about 51 ms batch execution.

---

## The nine lessons

### L1. Derive a fresh key for every piece of data, from one protected master key
- **APS:** "Each emission is encrypted with AEAD-AES-256-GCM-SIV under a fresh key derived from MSK" (MSK = master secret key, whitepaper p.9).
- **MCSA today** (`src/lib/server/crypto.ts`): **one key**, `CLINICAL_FIELD_KEY`, read from an environment variable, encrypts every clinical field. The format is `iv(12) || authTag(16) || ciphertext`, with a random 12-byte IV.
- **Why it matters:**
  - With random IVs, AES-GCM has a safe-use ceiling per key (NIST SP 800-38D: about 2³² encryptions per key with random IVs *(well known; not fetched)*). Per-record keys keep each key far below that.
  - One leaked key exposes everything; per-record keys limit the damage.
- **Recommendation:** use envelope encryption. A master key lives in a key vault and never in app memory longer than needed. Derive a key for each man with HKDF and encrypt his fields under it. The app stores only *wrapped* (encrypted) data keys.
- **Note on GCM-SIV:** APS uses AES-GCM-SIV (RFC 8452 *(well known; not fetched)*), which tolerates nonce mistakes. **Node 22 does not expose it**; I checked `crypto.getCiphers()` on Node 22.22.2 with OpenSSL 3.5.5 and found no SIV ciphers. So keep AES-256-GCM, and get the safety margin from per-record keys instead.

### L2. Crypto-shredding: real deletion, backups included
- **Standard:** NIST SP 800-88 Rev. 2 (26 Sept 2025) keeps "cryptographic erase (CE)" as the technique "commonly used across all encrypted media" and expands guidance on the keys used for it (NIST CSRC).
- **MCSA:** a POPIA deletion request today must find and erase every copy, including database backups, which is hard to prove.
- **Recommendation:** with L1's per-man keys, deleting his key makes every copy of his clinical data unreadable, including old backups, in one auditable step. Record the key destruction in the audit chain.
- **Lawyer check:** whether crypto-erase satisfies POPIA s24 deletion and the NHA record-retention duties together. Some health records must be **kept**, so the key policy must follow the retention schedule (an open lawyer and clinician item).

### L3. Key IDs and rotation
- **APS:** "Rotation is the lever APS provides against MSK compromise" (p.12), with scheduled and on-demand rotation.
- **MCSA today:** the encrypted format has **no key identifier**, so the key **cannot be rotated** without re-encrypting all data in one go. (The only `rotated_from` column, `0003_operational_core.sql:27`, is in the operational store, not the field-encryption format.)
- **Recommendation:** prefix each value with a version byte and a key ID. Support "decrypt with old, encrypt with new" during rotation. Rotate on a schedule, and at once on suspicion of compromise.

### L4. Bind every encrypted value to its record (associated data)
- **MCSA today:** `encryptField` passes **no associated data** to AES-GCM. In principle, someone who can write to the clinical store could swap one man's encrypted value into another man's row, and it would still decrypt cleanly.
- **Recommendation:** pass `table:column:row-id` as associated data, so a moved value fails to decrypt.
- The fix is small and needs no new dependency (`cipher.setAAD()` is built into Node).
- **Confidence: medium-high**, from standard AES-GCM practice. The attack needs database write access, so it's defence in depth, not an open door.

### L5. Nobody holds the master key alone (threshold secret sharing)
- **APS:** the MSK is "secret-shared among the N validators using a threshold scheme" (Shamir), and each organisation loads it into "its own KMS" (pp.6, 10).
- **Tooling that does this today:**
  - **OpenBao**, an open-source secrets manager under the Linux Foundation and an OpenSSF Sandbox project, "uses … Shamir's Secret Sharing to split the key into shares. A certain threshold of shares is required to reconstruct the unseal key". It also supports auto-unseal through a cloud key service (OpenBao docs).
- **Recommendation for MCSA's size:**
  - Keep the live master key in a managed key vault.
  - Split the **emergency recovery key** 2-of-3, between the founder, the co-founder or partner, and a trusted third party such as an attorney.
  - This directly reduces the "one builder" risk on the TIA form and stops any single insider decrypting everything.
- **Needs:** CLAUDE.md §12.3 approval for any new dependency (key-vault client, OpenBao) and §12.2 for any paid cloud resource.

### L6. Post-quantum protection for data in transit ("harvest now, decrypt later")
- **APS:** "All public-key encryption uses hybrid constructions combining classical and post-quantum algorithms". It uses X-Wing (X25519 + ML-KEM-768).
- **The standards are now real:**
  - **FIPS 203 (ML-KEM)** was finalised on **13 Aug 2024** (Wikipedia, NIST PQC standardisation).
  - **RFC 10024** (Proposed Standard, **10 Aug 2026**) defines the TLS 1.3 hybrids **X25519MLKEM768**, SecP256r1MLKEM768 and SecP384r1MLKEM1024.
  - NIST's draft IR 8547 (12 Nov 2024; reported as still not final in mid-2026) proposes deprecating RSA and elliptic-curve algorithms after 2030 and disallowing them after 2035.
- **Browsers:** Chrome has used the hybrid "automatic[ally] since Chrome 131 (Nov 2024)". Firefox ships it on by default in many releases. Safari is inconsistent (Encryption Consulting, updated 9 Sept 2026; a secondary source).
- **Why MCSA should care:** a man's crisis disclosures stay sensitive for decades. Traffic recorded today could be decrypted once quantum computers mature. Our **stored** data uses AES-256, which is considered quantum-safe *(well known; not fetched)*. The gap is the **connection key exchange**.
- **MCSA today:** Fly.io terminates TLS at its edge proxy. **Whether Fly.io offers X25519MLKEM768 is UNVERIFIED.** A Fly community question asking for a "public roadmap … for PQC readiness" (9 Jul 2026) closed with no visible staff answer.
- **Recommendation:**
  1. Test the live domain from your own machine for X25519MLKEM768 (for example, OpenSSL 3.5's `s_client -groups X25519MLKEM768`). I can't test it from here, because my sandbox's proxy intercepts TLS.
  2. If Fly doesn't offer it, ask Fly, or put a post-quantum-capable edge in front.
  3. Make "post-quantum key exchange on all public endpoints" a B9 requirement.

### L7. Confidential computing for the most sensitive processing (the in-country AI)
- **APS:** decryption and execution happen only inside attested hardware enclaves. "The adversary cannot extract secrets from an honest validator's enclave".
- **What this offers MCSA:** the pro-side **AI transcription and summaries** (approved on condition of POPIA compliance) are the most sensitive processing we'll do. Running them in a confidential VM or enclave means even the cloud host and our own admins can't read consultation audio in memory.
- **Availability in SA is UNVERIFIED:**
  - **AWS Nitro Enclaves:** the docs say "supported in all AWS Regions". Africa (Cape Town) isn't named, so confirm in the console before relying on it.
  - **Azure confidential VMs:** "only available in select regions". The FAQ doesn't mention South Africa North.
- **Recommendation:** put it on the roadmap, not the pilot. Make it an evaluation criterion when choosing the in-country AI host (L7 together with POPIA s72). Note that our verified in-region option, Azure Speech in South Africa North, is a managed service, not a confidential VM.

### L8. Default-deny isolation: we already do this; keep it and prove it
- **APS:** "default-deny contract isolation"; "Trust domains govern which contracts may interact" (p.13).
- **MCSA today:** six schemas, each with its own login role (`0001_stores.sql`). The monitor role gets **column-level** grants only (`0011_monitor.sql:39–42`). A `store-isolation` audit script runs in CI.
- **Lesson:** this matches a state-of-the-art confidential-execution design. **It's a strength to show the judges** under "Technical support & security robustness". Keep the audit script blocking.

### L9. Name what you don't protect, and watch for leakage through normal features
- **APS states its limits plainly:**
  - "We do not protect against side-channel attacks that may arise from memory access patterns observable by the enclave host" (p.2).
  - "More work needs to be put into learning how to design smart contracts that do not expose the private state via its normal functionalities" (p.3). Its example: trading pools leak depth through slippage.
- **The MCSA equivalent, found in our own code (new finding, F-010):** the audit log records **who** triggered health-revealing events, even though it hides the details.
  - `src/lib/server/posts.ts:129`: `auditEvent(input.accountId, 'review.queued', …)`. The actor is the **man's account**, and the event type says his post entered the **distress** queue.
  - `src/lib/server/triage.ts:57`: `auditEvent(opts.raisedBy ?? 'anonymous', 'ticket.created', …)`. The actor is the **man**, and the event type says he raised a **crisis ticket**.
  - The code deliberately removes source and tier ("ids only: source + tier would let a reader … infer health state"). Even so, **actor plus event type already reveals it.** Anyone with the audit role (`mcsa_au_role` has SELECT on `audit.log`, `0002_audit_chain.sql:57`) can list which men had distress flags or crisis tickets. That's inferred health information, special personal information under POPIA s26.
  - The monitor view hashes the actor with unsalted `md5(l.actor)` (`0011_monitor.sql:51`). The monitor alone can't reverse it, but anyone holding the account list can recompute it.
- **Recommendation:**
  1. For health-revealing event types, record a **keyed pseudonym** of the man (an HMAC with a secret held outside the audit store), not his account ID, and keep the link only in the clinical store.
  2. Replace `md5(actor)` with a keyed HMAC.
  3. Add a **"What we don't protect against"** section to the security doc: device compromise; screenshots (a PWA can't block them, as already listed in CLAUDE.md); traffic timing; metadata.
- **Lawyer and clinician check:** the audit log exists for accountability. Pseudonymising must keep the ability to investigate misuse.

---

## What NOT to copy
- **The blockchain or ledger itself.** It conflicts with POPIA deletion and correction, it's unnecessary for a single operator, and it adds attack surface.
- **"Enclaves solve everything" thinking.** APS itself excludes side channels and physical-access patterns. Enclaves are a layer, not a guarantee.
- **Building our own crypto.** Every recommendation above uses standard primitives (AES-GCM, HKDF, HMAC, ML-KEM through TLS libraries) and existing tools. The code comment in `crypto.ts`, "Never roll your own crypto", stays right.

## Priority roadmap (my judgment; effort is a rough estimate)

| # | Change | Lesson | New dependency? | When |
|---|---|---|---|---|
| 1 | Associated data on every encrypted field | L4 | No | **Now** (small) |
| 2 | Pseudonymise actors on health-revealing audit events; keyed hash in the monitor view | L9 / F-010 | No | **Now** |
| 3 | Key ID and version in the encrypted format, plus a rotation path | L3 | No | Pilot (M1) |
| 4 | Per-man derived keys (HKDF) + crypto-shredding for deletion | L1, L2 | No (HKDF is built in) | Pilot (M1), **after lawyer sign-off** on retention |
| 5 | Managed key vault + 2-of-3 split recovery key | L5 | **Yes** (§12.3; maybe §12.2) | Before real users |
| 6 | Test and require post-quantum TLS on public endpoints | L6 | Maybe (edge) | Before real users |
| 7 | Confidential computing for in-country AI | L7 | Yes | Roadmap |
| 8 | "What we don't protect against" section | L9 | No | Now (documentation) |

Items 1–4 belong in backend spec **B5 (storage and keys)**; items 5–7 in **B9 (cybersecurity)**. Each goes to Claude Code as its own brief (one job per brief), with a test first.

## How to say this to the judges (one line)
"We designed MCSA's data protection to the same principles as Circle's Arc Privacy Sector: default-deny isolation, per-record keys, rotation, threshold-held master keys and post-quantum transport. We did it **without a blockchain**, because POPIA gives men the right to be forgotten."

*(Use only once items 1–4 are built. Until then, say "designed to", not "built to".)*

## Sources
- Arc docs, Opt-in privacy: https://docs.arc.io/arc/concepts/opt-in-privacy
- APS whitepaper (8 Jun 2026): https://6778953.fs1.hubspotusercontent-na1.net/hubfs/6778953/PDFs/Whitepapers/Arc_Privacy_Sector%20(5).pdf
- RFC 10024: https://www.rfc-editor.org/info/rfc10024/
- NIST PQC standardisation (FIPS 203 date): https://en.wikipedia.org/wiki/NIST_Post-Quantum_Cryptography_Standardization
- NIST IR 8547 summary (secondary): https://www.encryptionconsulting.com/nist-ir-8547-2030-2035-action-plan/
- Browser PQC support (secondary): https://www.encryptionconsulting.com/pqc-support-in-web-browsers/
- Fly.io community PQC question: https://community.fly.io/t/post-quantum-cryptography/28254
- OpenSSL PQC readiness: https://openssl-corporation.org/post-quantum.html
- NIST SP 800-88 Rev. 2 news: https://csrc.nist.gov/News/2025/guidelines-for-media-sanitization-rev-2
- OpenBao seal/unseal: https://openbao.org/docs/concepts/seal/
- AWS Nitro Enclaves: https://docs.aws.amazon.com/enclaves/latest/user/nitro-enclave.html
- Azure confidential VM FAQ: https://learn.microsoft.com/en-us/azure/confidential-computing/confidential-vm-faq
- Repo snapshot `0b0dd837`: `src/lib/server/crypto.ts`, `posts.ts:129`, `triage.ts:57`, `db/migrations/0002_audit_chain.sql`, `0011_monitor.sql`
