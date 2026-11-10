# SASL brief: South African Sign Language clips for the help card, consent and joining

*Session B, L400 (10 Nov 2026). Post-demo build, workstream 2 item 3. This is a people-and-budget item. The build makes the slots, the player, the captions and the switch. It records and fakes nothing: no sign language is generated, animated, avatar-signed or machine-made, ever (operator, 9 Nov; Experience Excellence M8, 17 Oct: the clips wait for a Deaf-led partner).*

## Why

SASL is recognised in law as a South African language ⟦NEEDS-SOURCE: the Act and its date, from the lawyer or the Government Gazette; not cited from memory⟧. For many Deaf men it is their first language and written English is a second one. A help card, a consent notice and a joining flow in written English only are not theirs. Captions help hard-of-hearing men; they do not replace sign for a Deaf man whose first language is SASL.

## What the build already provides (code, no clips)

| Place | Slot | What shows until a clip exists |
|---|---|---|
| Help card (A8 and `/help`) | A SASL slot below the numbers, never above them | One plain line: "Sign language (SASL) video: not recorded yet." Numbers stay first. The card stays under 50 KB and works with no data and no JavaScript, so the clip, when it exists, is a link to a separate file, never inside the card. |
| Consent (A2, A2b) | A SASL slot with player and captions | The same plain line. |
| Joining (A0–A3, ON-08) | A SASL slot per step | The same plain line. |
| Accessibility settings (N31) | "Show sign language (SASL) clips" switch, on the phone only | The switch works now; with no clips it says so. |

## What we need from a partner

1. **A Deaf-led organisation** to lead the work. Recommended first contact: **DeafSA** (Deaf Federation of South Africa). The operator approaches them; the build never contacts anyone.
2. **Two accredited SASL interpreters**, or Deaf native signers working with an interpreter, for each clip: one signs, one checks. Credentials recorded by the operator.
3. **A Deaf reviewer** who did not sign the clip, to approve each one before it goes in.
4. **A clinician** to review the help-card and crisis clips for meaning (the same review as the written crisis words: ⟦CLINICIAN-UNSIGNED⟧ until then).

## The scripts (the exact words to sign)

The clips sign the **same approved words** as the screen. They never add a promise, an hour or a cost the screen doesn't carry.

| Clip | Source of the words | Length guide |
|---|---|---|
| Help card | `src/lib/generated/crisis-card.html` (generated; read it from the file, never retyped). Each line's name and what it does. The **numbers are shown on screen, not signed digit by digit**, so a wrong signed digit can never mislead. | 60–90 s |
| Consent (A2) | the consent wording in `src/lib/server/consent-wording.ts`, the version current on the day of filming. Each later wording change needs a new clip, or the clip is taken down. | 2–3 min |
| Your data, your call (A2b) | the four switches as worded on screen | 60 s |
| Joining | each joining screen's own words | 30–45 s each |

## Technical spec for the files (so they drop straight in)

- MP4 (H.264, AAC silent track or none), **480p**, 24–30 fps, plain background in contrast with the signer's skin and clothing, signer's hands and face always in frame.
- A **WebVTT** caption file per clip (`.vtt`), written from the script, checked by a person.
- Target under **2 MB per minute**. Clips are **never precached**: a man downloads one only when he presses play, and the player says the size before he does ("about 1.5 MB").
- File names: `sasl-<place>-<wordingVersion>.mp4`, so a wording change can never play an old clip by accident.

## Consent and rights for the signers

- Written release from each signer for this use, in this app, for a stated period.
- Signers are paid. Budget per clip: ⟦NEEDS-SOURCE: interpreter rates, from the partner's own quote⟧. No figure is invented here.
- No signer is identified by name in the app unless they ask to be.

## Who waits for whom

| Item | Waits for |
|---|---|
| Choosing the partner | Operator |
| Interpreters, Deaf reviewer, filming | Partner + budget |
| Crisis and help clips' meaning | Clinician |
| Signer release wording | Lawyer |
| Dropping the files in | Build (one class A loop for the help card; the slot is already there) |
