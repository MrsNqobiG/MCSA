# Proposal — a help route that needs no speech and no typing (E6) · CC-DECIDES → operator + clinician

*Accessibility addendum v3.4, E6. The design target may be on a ventilator, have affected speech, or be unable to type. A `tel:` link assumes a conversation; an SMS assumes typing. Nothing here ships without: the number verified under §12.4 by a human dial, the message wording signed off by a clinician, and confirmation that the receiving service accepts a message from an unattended sender. **No number is typed in this document; every candidate is a pointer to a source file.***

## 1. A single-activation text route: `sms:` with a pre-composed body

- Mechanism: an `<a href="sms:<number>?body=<text>">` on the help card. One activation opens the phone's messaging app with the text filled in; on most Android handsets a second activation sends. Two switch presses; no typing; no speech.
- Candidate lines: the crisis card's own SMS/WhatsApp routes (`docs/extracted/crisis-lines.json` holds a WhatsApp line; `docs/ManCaveSA-Loop3-Existing-Solutions.md` §"SADAG WhatsApp / SMS" names SMS call-back numbers) — **all unverified until dialled/messaged by a person**.
- The prewritten message is a **clinical artefact, not copy**: what a man in danger should be able to send with one press, in five languages, to a service that will act on it. Drafted by nobody until the clinician says what it should say.
- Unknowns to settle by test on a real handset: whether `?body=` is honoured (Android: yes on most; iOS uses `&body=`), whether the receiving service replies to an unattended sender, what it costs the man (SMS is not free on prepaid), and what happens with no signal (the card must say so).

## 2. The GBV Command Centre USSD code

- `docs/ManCaveSA-Loop3-Existing-Solutions.md` §"GBV COMMAND CENTRE" records a free USSD "please-call-me" code published for the Command Centre, including for persons with disabilities. A USSD code cannot be reliably launched from a web link: `tel:*120...%23` behaviour varies by handset and browser (some dial, some strip `*`/`#`, some refuse). It must be **tested on real Android handsets** before the card offers it, and shown as text to type if the link cannot dial it.
- The number itself stays `⟦NEEDS-SOURCE / §12.4 unverified⟧` until a person dials it.

## 3. What the card would show (if approved)

A fourth kind of row beside Call / WhatsApp: **"Send a message instead — one tap"**, only for lines a human has confirmed accept unattended SMS, with the clinician's message, and a plain note about cost and signal. Nothing else on the card changes; the zero-JS, ≤50 KB rules hold (an `sms:` link is one line).

## Decision requested

Operator + clinician: whether to pursue (1), (2) or both; who confirms the receiving service's behaviour; and the message text. Until then this stays a proposal and the honesty report says the help path assumes a man can speak or type.
