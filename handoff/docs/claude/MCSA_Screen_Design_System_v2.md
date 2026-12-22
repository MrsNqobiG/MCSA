# MCSA — Screen Design System v3

**4 September 2026 · supersedes v2 (the Fraunces/Archivo field-manual direction), the cream canvas, and the two-brown experiment**

---

## Limitations first

- Screens are HTML/CSS rendered through headless Chromium at 4× (390×844 CSS → **1560×3376** PNG). They are not AI-generated images. No image-generation model is available in this workspace; a search of the connector registry found none.
- Contrast figures are computed (WCAG 2.1 relative luminance) and verified by re-derivation. Everything else here is design judgment and has **not** been externally reviewed.
- Avatar art is cropped from the operator's Avatar Creator sheet at grid-probed coordinates. Source parts are ~140 px, so large previews are upscaled and softer than the surrounding UI.
- Crisis numbers were verified 4 Sep 2026 against SADAG's helpline directory and findahelpline.com, cross-agreeing where they overlap. They are re-checked monthly and the date is on-screen.
- **D1–D4 (moderator) are inferred, not quoted.** The Journey Logic has no moderator part. Those four are assembled from NODE A11 (one-tap report control), NODE A13 (a human moderator is present in every live session) and NODE B4 (a report about an expert routes to human review). Every other screen's governing rule is quoted from a project document.

---

## The colour rule — one brown

A two-brown scheme (`#2B1D14` chrome + `#592D11` content) was built and reverted at the operator's direction. The current, reconstructed-from-reference scheme is:

| Role | Hex | Carries |
|---|---|---|
| Page | `#FFFFFF` | the canvas |
| Card surface | `#FBF7F2` | every card, borderless, ink text |
| The brown | `#2B1D14` | chrome, emphasis blocks, primary buttons, active chips, the help floor, the tab-bar action |
| Cream on brown | `#FBF6EF` | headline text on brown |
| Muted on brown | `#BDB5AD` | body text on brown |
| Eyebrow on brown | `#DCC9B2` | section labels on brown |
| Ink / body / muted | `#2B1D14` / `#4A3527` / `#6F5340` | text on white and on card |

**Computed, not eyeballed:** ink on card **15.28** AAA · body on card **10.76** AAA · muted on card **6.59** AA · cream on brown **15.16** AAA · muted on brown **8.05** AAA · eyebrow on brown **10.12** AAA · ink on white **16.30** AAA · nav-inactive `#8A6A50` on white **4.93** AA.

A shade-400 `#A67C52` fill carries no text in either direction (3.47 on cream, 4.37 on ink — both fail AA), which is why the mid-brown "faded" fills were removed entirely rather than re-toned.

---

## Form language

Soft rounded cards on white; Inter throughout; pill chips; airy 20 px gutters; a five-slot tab bar with a centre action. Radius 16 px on cards, 14 px on buttons, 999 px on chips. No gradients except the hero veil, no shadows except the centre action.

Semantic state is carried by **shape and word**, never hue: `Verified` is a solid outline with a tick, `Pending` a dashed outline. That also resolves colour-blind access.

---

## Global rules enforced on every screen

- **Help floor.** `I need help now` renders at the bottom of every app screen except A6 (which *is* the help screen) and the WhatsApp screens (a different surface — the crisis footer rides every outbound message instead). Sub-label: `OFFLINE · NO ACCOUNT · NO DATA`.
- **Prototype banner.** Non-dismissable, directly under the status bar.
- **Naming sweep (Audit finding G).** No screen uses *triage*, *assess*, *detect* or *diagnose*.
- **An automated pass runs at render time on every screen** and checks content overflow, elements colliding with the help floor, a missing help floor, and banned vocabulary. All 71 screens below pass clean.

---

## Screens built — 71

**Member core, Boards 1 & 2 (15)** — A0 landing · A1 role fork · A2 avatar builder · A3 consent · A4 home feed · A5 post + routing moment · A6 room discover · A7 room home · A8 messages · A9 brotherhood map · A10 profile · A11 settings · A12 notifications · A13 recognition · A14 privacy centre

**Member, spec gaps (15)** — crisis severity · the help screen · daily check-in · rally moment · edit identity · expert profile · find a pro · free-resource directory · resource detail · DM conversation · learn · a course · live session · mentorship · contact us

**Avatar build flow (12)** — AV0 intro · AVR surprise me · AV1 age · AV2 skin · AV3 hair · AV4 colour · AV5 beard · AV6 eyewear & detail · AV7 clothing · AV8 backdrop · AV9 pose · AV10 review

**Expert, Journey Logic Part B (10)** — E1 role fork (B1) · E2 pending state (B2) · E3 credential upload (B3) · E4 under human review (B3) · E5 expert home + on-call (B4) · E6 Tier-1 first-to-claim (A7/B4) · E7 the claimed conversation · E8 timeout → backup roster (A7) · E9 publish for pinning (B4) · E10 reported to review (B4)

**Mentor, NODE A14 (3)** — M1 your big brother · M2 the daily thread · M3 mentor escalation

**Moderator, inferred (4)** — D1 report queue · D2 a single report · D3 action recorded · D4 moderating a live room

**Verifier, NODE B3 (3)** — V1 verification queue · V2 one application · V3 decision recorded

**Privileged, NODE C1–C4 (5)** — P1 justification checkpoint · P2 the audit chain · P3 bulk-decryption alert · P4 subject deletion (POPIA s24) · P5 operational heartbeat

**WhatsApp channel, Build Plan 4.1 (4)** — W1 fixed-menu front door · W2 what is this + generic install link · W3 distress inbound → static crisis block only · W4 opt-out and what the channel store holds

---

## Where the design refuses to do the obvious thing

Each of these is a DENY line from the Journey Logic rendered as a screen, not as prose:

- **A13 is Recognition, not reputation.** A plain count, months that never fall, "counted" instead of "+40", and a closing line saying why there is no score. The reference board specified a rising reputation chart with points-per-action; that contradicts NODE A9 (variable-reward loops DENIED, no comparison to other men). **Still awaiting the operator's ruling.**
- **E3/E4/V1–V3** show no auto-approve control anywhere, because none exists and none will be added.
- **E6** states that reachability never lowers the severity tier.
- **M3** stops the mentor and hands the crisis up, in the mentor's own screen.
- **P1** puts the speed bump on the privileged path and says so — the man is never asked to justify anything to reach help.
- **W3** answers a disclosure with one static block and stops: no question, no acknowledgement, no routing, because anything more lands the crisis on Meta's servers.
- **P3** shows the alert threshold as an em-dash, "auditor to set", rather than a plausible-looking number. So does A5's median-time-to-a-human.

---

## Open decisions for the operator

1. **A13 Reputation vs Recognition** — built as Recognition per NODE A9. Unresolved.
2. **Numbering collision.** The reference board labels screens A0–A14; the inventory labels different screens A0–A26. Files are prefixed `B1_`/`B2_` vs `SPEC_` as a stopgap. Unresolved.
3. **Screen count.** The inventory states 47 screens but enumerates 56 (A 27, E 10, M 3, D 4, V 3, P 5, W 4). Its phase table also disagrees with its own text: Phase 1 lists 15, not 12; wireframe-only lists 21, not 16. Phases 2 and 3 reconcile exactly. Unresolved.
4. **Navigation.** Built as a five-slot bottom tab bar with a centre action. The screen map specifies a seven-item left icon rail, which is poor on a 390 px phone. Deviation is deliberate and reversible.

---

*Certificate strength, per layer. **Colour, contrast, and the overflow/collision/vocabulary audit: verified by reconstruction.** **Layout, copy, and the visual language: passed disciplined self-review; not externally judged.** **D1–D4 sourcing: inferred, and flagged as such wherever it appears.***
