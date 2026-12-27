# Clinician sign-off: the crisis path

**Status: NOT SIGNED.** Nothing in this file has been reviewed by a clinician. The build never marks any item signed; only the clinician does, in writing, item by item (CLAUDE.md §2, §13; Appendix #4).

Started 10 Nov 2026 by session A (post-demo prompt, workstream 1, item 7). Each item names: where it lives, what it says today, and the decision needed. Values are read from the files, never retyped here: open the file to see the value.

## 1. The help card: what each organisation does (L304, new 10 Nov)

Where: `docs/extracted/overrides/crisis-lines.override.json` (field `what`), rendered on `/help` and the app's help screen.

| Row | Words on the card | Source the words came from |
|---|---|---|
| SADAG Suicide Crisis Line | Talk to a trained counsellor. SADAG is a mental health NGO. | sadag.org, Suicide page and About |
| Cipla Mental Health Helpline (via SADAG) | Talk. Mental health support. A helpline listed by SADAG. | sadag.org home page (no description of this line given) |
| SADAG WhatsApp | Text instead of calling. From SADAG, a mental health NGO. | sadag.org home page, WhatsApp numbers |
| LifeLine | Talk to a trained professional: trauma, suicide, relationships and more. | lifelinesa.co.za, About and home page |
| GBV Command Centre | Violence or abuse at home. Social workers answer and can connect you to the police. | gbv.org.za/about-us |

Decide: are these words safe and accurate for a man in crisis? Should any line say less, or point a man to a different row first? (No hours or cost are shown until a person confirms them by phone: CLAUDE.md §12.4.)

Raised by the 10 Nov review, for the clinician (and the operator, who approved the drafts as written):
- GBV: "Social workers answer" is stronger than its source ("employs social workers"); it can read as if a social worker always picks up. A closer wording would be "Staffed by social workers."
- LifeLine: "Talk to a trained professional" matches its source, but in a crisis it can read as a promise of who will answer.
- "NGO" (SADAG rows) is not plain language for a man in crisis.
- The in-app help screen's "Free. 24 hours." under the heading was dropped on 10 Nov (same rule); a saved demo item still says "talk, 24 hours, free" (demo data on the Saved screen, `src/lib/mockup/logic.js`).

## 2. Values the crisis path runs on, all marked ⟦CLINICIAN-UNSIGNED⟧ today

| File | What it decides |
|---|---|
| `config/triage.v0.json` | The severity tier for each source (e.g. "I'm not safe", a heavy check-in, a lexicon match); which check-in faces escalate (`checkinEscalates`); the Tier-1 timeout before fallback |
| `config/lexicon.v2.json` | The words and idioms that pre-sort a post to the human queue (they never block a post or decide anything) |
| `config/crisis-retry.v0.json` | How often the phone retries "I'm not safe" while open; `lateTicketMaxAgeSeconds` (whether a very late request is still raised) |
| `config/crisis-ticket-lifecycle.v0.json` | The claim lease (600 s), what "first contact made" and "still with him" mean, and when a lapsed claim returns to the queue |
| `config/copy-overrides.v0.json` | The plain lines a man sees on the crisis path ("Sent to the on-call team", "Saved on this phone, not sent yet", the heavy-day card) |

Decide each value, in writing, with the date.

### When words can't be opened (27 Dec, L942): six lines, none read by a clinician yet

A fault on our side (a lost or wrong key, a damaged value) can leave a man's words unreadable. The request itself, its tier and its time are still there.

1. The professional, on the queue: "The words with this request could not be opened. The fault is on our side, and it is recorded. The request is still yours. Someone may still need help: do not wait for the words." Is that the right instruction, or should it name a first step, or go to a second professional?
2. The professional, above the messages: "Some words here could not be opened. The fault is on our side, and it is recorded. They may be urgent: do not wait for them."
3. The man, above his messages: "One or more messages could not be opened. Please use a number above now."
4. In place of the message itself, for both: "(This could not be opened. The fault is on our side.)"
5. A professional who can't sign in, because the stored second factor can't be opened: "We could not check your code. The fault is on our side, not yours, and it is recorded. If you added a passkey, use that. If not, sign in with one of your recovery codes. Tell an admin too, and call another on-call professional if you are on duty." The same professional, when this server holds no key at all, already at the passphrase: "We could not finish your sign-in. The fault is on our side, not yours. Use one of your recovery codes, below. Tell an admin too, and call another on-call professional if you are on duty."
6. A man whose note to the team is lost, sent only when an admin presses the button: "Something you wrote to MCSA could not be opened. The fault is on our side. Please write it again."

**Should he be told at once?** If the professional can't open a care message, the man is not alerted. He sees line 3 only if he opens his messages again. Should he be told, and in what words? The same question holds for words sent with a request, which the app does not send today but the server accepts.

### The word list, version 2 (25 Dec): 47 new English terms for suicide and self-harm, none read by a clinician yet

A match shows him the help card, puts the post in the human queue (if his crisis features are on) and, by the operator's F1 decision, closes replies on that post. It never blocks the post and sets no tier.

1. **"I don't want to be here anymore" is not on the list.** It is a common way to say it, and also how a man talks about a job or a town. Should it be?
2. **"Suicide" on its own is on the list.** A man who writes that he lost his brother to suicide is offered help and seen by a person, but other men can no longer answer his post. Is that right for a man who is grieving?
3. Other false alarms accepted: "kill myself laughing", "wanted to die" from embarrassment, "don't want to die", running "suicides" in training, "Suicide Squad", "take my life seriously", "shoot myself in the foot", "overdose on the pap". Keep, or narrow?
4. Others left out: "kms" (kilometres here) and "kys", "cut myself" and "hurt myself" alone, "don't want to live" alone, "unalive", and a man writing about someone else ("he wants to die"). Should any go in?
5. The card says "Heavy day?" even when he writes that he wants to kill himself. Is that the right opening?

## 3. Behaviour that needs a clinical judgement

1. A heavy check-in raises a ticket that is never Tier 1 on a tap alone. Is that right?
2. With no signal when the app opens (L309, the offline session hint, operator 10 Nov): if he was signed in on this phone, "I'm not safe" shows the numbers first, then asks him the in-the-moment question (the phone cannot know his Crisis-features switch offline). A Yes keeps the request, encrypted, and sends it when signal returns. If the server then says he is signed out, he sees: "Not sent: you're signed out on this phone. Please use a number above now." (`ticketSignedOut`, new, unsigned). Is asking him again offline right, even when his switch was on? Are the words right?
3. Unassessed tickets (no tier) sort after Tier 2 and 3 in the expert's queue and are not counted on its line (L301). Should they count, or sort higher?
4. Whether checking the queue by hand (no phone is alerted until a paid provider is approved) is acceptable beyond a synthetic demo.
5. **#44 the care thread (A1-13).** A man's own consented Tier-1 "I'm not safe" opens a thread; the claiming expert reads it (with a reason, logged) and answers. Loop 1 is server-only, with NO member-facing copy yet, and no AI or lexicon on any message. 'Seen by a counsellor' is NOT built. For you: is a one-to-one thread with the on-call expert the right shape for a man in a Tier-1 moment, what opening/holding/closing words should it carry, and should the expert see his earlier check-ins or ticket text in it? All of its wording, when written, is unsigned until you sign it.

## 4. Privacy facts for the clinician and the lawyer together

- A heavy check-in writes a ticket row and an audit pair, so anyone who can read those knows the mood was an escalating one (L303). This is by design (the human queue must see it).
