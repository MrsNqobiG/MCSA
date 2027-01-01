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
| `config/lexicon.v2.json` | The words and idioms that pre-sort a post to the human queue (they never block a post or decide anything). The words about suicide and self-harm are signed on their own page: `clinician-suicide-words.md` |
| `config/crisis-retry.v0.json` | How often the phone retries "I'm not safe" while open; `lateTicketMaxAgeSeconds` (whether a very late request is still raised) |
| `config/crisis-ticket-lifecycle.v0.json` | The claim lease (600 s), what "first contact made" and "still with him" mean, and when a lapsed claim returns to the queue |
| `config/copy-overrides.v0.json` | The plain lines a man sees on the crisis path ("Sent to the on-call team", "Saved on this phone, not sent yet", the heavy-day card) |

Decide each value, in writing, with the date.

### When words can't be opened (27 Dec, L942): twenty-four lines, none read by a clinician yet

A fault on our side (a lost or wrong key, a damaged value) can leave a man's words unreadable. The request itself, its tier and its time are still there. With no key on the server at all, words sent with a new request are not kept (the request is, and says so, line 7); a check-in is not kept either, but a heavy one still puts its request on the queue.

With no key no professional's phone can ring: only someone who is already signed in and looking at the queue sees the request. A man who pressed "I'm not safe" still reads "Sent to the on-call team." and "Write to them", and the page behind that link says that messages can't be sent (line 14). Later he can read "Nobody on call has taken your request yet. Please use a number above now. Your request stays open." Must he be told at once to use a number, and in which words?

1. The professional, on the queue: "The words with this request could not be opened. The fault is on our side, and it is recorded. The request is still yours. Someone may still need help: do not wait for the words." Is that the right instruction, or should it name a first step, or go to a second professional?
2. The professional, above the messages: "Some words here could not be opened. The fault is on our side, and it is recorded. They may be urgent: do not wait for them."
3. The man, above his messages: "One or more messages could not be opened. Please use a number above now."
4. In place of the message itself, for both: "(This could not be opened. The fault is on our side.)"
5. A professional who can't sign in, because the stored second factor can't be opened: "We could not check your code. The fault is on our side, not yours, and it is recorded. If you added a passkey, use that. If not, sign in with one of your recovery codes. Tell an admin too, and call another on-call professional if you are on duty." The same professional, when this server holds no key at all, already at the passphrase: "We could not finish your sign-in. The fault is on our side, not yours. Use one of your recovery codes, below. Tell an admin too, and call another on-call professional if you are on duty."
6. A man whose note to the team is lost, sent only when an admin presses the button: "Something you wrote to MCSA could not be opened. The fault is on our side. Please write it again."
7. The professional, when a request came with words the server could not keep: "He sent words with this request, but we could not keep them. The fault is on our side. Someone may still need help: do not wait for the words."
8. The professional, when his own message could not be stored: "We cannot say that was sent. Your words are still here: try again. If it keeps failing, do not wait for it: tell an admin." He has no other way to reach the man: we hold no phone number. What should he do?
9. In the man's own file, when a value is lost for good: "Entries that are lost for good: 1. Each says that it could not be opened where it stands. The fault is on our side. Asking again will not bring them back." The page he downloads it from says: "Entries that are lost for good: 1. The fault is on our side. Asking again will not bring them back."
10. In the man's own file, for a request whose words the server could not keep: "You sent words with this request, but we could not keep them. The fault is on our side."
11. The professional, in place of the team's own earlier replies, only during a security lockdown and only for a request he claimed after it began: "(An on-call professional wrote here. It is not shown during a security lockdown while his words cannot be opened.)" At every other time he now sees what the team already wrote to the man, also when none of the man's own words open. Is that right?
12. The man, when his heavy check-in could not be saved but its request is already on the queue: "Your request is in the list the on-call team works through. Nobody has been alerted, and it may not be read soon. Your check-in could not be saved: the fault is on our side." then "It stays on this phone. We try again each time you open Home." If the phone could not keep it either, the second part is "This phone could not keep it either." He is told once, not each time he opens the app, and only while nobody has taken or closed the request. The help card above it then says: "Your request is in the list the on-call team works through. Nobody has been alerted, and it may not be read soon. If you need someone now, use a number above." It says nothing about the check-in. The notice has the heading "Your check-in" and two buttons: "See the help numbers" first, then "OK". The words themselves do not say "if you need someone now, use a number"; only the first button leads there. Must the words say it, and is that the right button to put first? He only tapped a face: is "your request" right, or must it say that tapping that face put him on the list? The line can also come by itself when the app is next opened, when somebody else may be looking at the phone: may it?
13. The man, when any other check-in could not be saved: "Your check-in is saved on this phone, not sent yet. The fault is on our side. We try again each time you open Home." If the phone could not keep it either: "Not saved: the fault is on our side. Try again later." **After the heaviest face this is the worse case: no request reached anybody.** The help screen opens first and says nothing about it; the line comes when he leaves that screen, with the buttons "See the help numbers" first, then "OK". Must the help screen say at once that his check-in did not reach the team, and must the line say that nobody has seen it and that he can use a number now? The same buttons stand under the lines he reads after that face with no signal or when he is not signed in. When he takes back his yes to keeping feelings, a check-in that still waits is deleted unsent, the heaviest face too, so no request comes of it. The page where he takes it back says so before he confirms.
14. The man, on his messages, when this server can keep no message: "Messages can't be sent now. The fault is on our side. Please use a number above now." The box to write in is taken away, so he does not write words that go nowhere. "Check for a reply" and "Stop messages" stay. Is taking the box away right?
15. The man, when it is not known whether his message was stored: "We can't tell if that was sent. The fault is on our side. Please use a number above now. Your words are still here to try again."
16. A professional who has no second factor yet, when this server holds no key: "An authenticator app can't be set up now: the fault is on our side. Set up a passkey instead, or tell an admin. Then stay signed in: until this is fixed, you can only sign in again with a recovery code. If a man is waiting, call another on-call professional."
17. The professional, on his messages with a man, when this server can keep no message: "You can't write to him now. The fault is on our side. Tell an admin, and do not wait for it." The box is taken away, and what he wrote is shown to him. As at line 8, he has no other way to reach the man.
18. When a value could not be opened this time. The page he downloads his file from says: "It is not complete. Entries that could not be opened now: 1. The fault is on our side. Download it again later, and before you delete your account." The file itself opens with: "THIS COPY IS NOT COMPLETE. Entries that could not be opened now: 1. Each says so where it stands. The fault is on our side. Ask for your file again later, and before you delete your account."
19. The man, under "Who has seen your record", when a professional opened his request and the words did not open: "opened your help request, but could not read your words". The page has a link "I need help now".
20. The man, in the same place, when only the team's own earlier replies could be read: "opened your help request. Your own words could not be read, but what the team wrote to you could".
21. The man, on his messages, after "Check for a reply": "No new reply yet. If you need someone now, please use a number above." or, also after "Send", "There is a reply below that was not on this page before you pressed the button." When his sign-in had ended, or nobody can look it up now: "We did not look for a reply. You are signed out. Sign in to see your messages." or "We did not look for a reply. We can't tell who is signed in now. The fault is on our side."; after "Stop messages": "Your messages are not stopped. You are signed out. Sign in, then stop them." or "Your messages are not stopped. We can't tell who is signed in now. The fault is on our side." The numbers stand above each.
22. The man, on the Contact page, in place of an answer to a note whose words are lost for good: "We lost these words for good, so nobody can answer them. The fault is ours. Please write it again." Nobody can tell whether that note held anything heavy. The link "I need help now" stands at the top of the page; should the line repeat it?
23. The same man, while the words may still open later: "We can't open this one now, so nobody can answer it yet. The fault is ours. You can write it again."
24. The man, beside his request to the brother's fund, while the words may still open: "We can't open what you wrote, so nobody can answer it now. The fault is ours. The words may open again. If you don't want to wait, you can take it back and ask again." or, when he can't ask again now, "We can't open what you wrote, so nobody can answer it now. The fault is ours. The words may open again, so leave it here if you can. If you take it back, you can't send a new one now." When they are lost for good: "We lost what you wrote for good, so nobody can answer it. The fault is ours. You can take it back and ask again." or "We lost what you wrote for good, so nobody can answer it. The fault is ours. You can take it back, but you can't send a new one now." Nobody can tell whether that note held anything heavy. "I need help now" stands at the top of the page; should the line repeat it?

**The heaviest face twice in a day.** Each tap puts its own request on the queue, also while an earlier one still waits or after a professional took it. So a professional may see two requests from one man, and nothing he says again is missed. Is that right?

**Should he be told at once?** If the professional can't open a care message, the man is not alerted. He finds out only if he looks: on his messages (line 3), in his own file (lines 4, 9 and 18), or under "Who has seen your record" (lines 19 and 20), and there only when none of his own messages open. If some open and some don't, that page says only that his help request was read, to respond to it. Should that line say that a part could not be read? Should he be told, and in what words? The same question holds for words sent with a request, which the app does not send today but the server accepts.

### The word list, version 2 (25 Dec): 47 new English terms for suicide and self-harm, none read by a clinician yet

They are live and marked as not signed. The words, the ones left out, the mistakes they make and the questions for you are on one page: `clinician-suicide-words.md`.

## 3. Behaviour that needs a clinical judgement

1. A heavy check-in raises a ticket that is never Tier 1 on a tap alone. Is that right?
2. With no signal when the app opens (L309, the offline session hint, operator 10 Nov): if he was signed in on this phone, "I'm not safe" shows the numbers first, then asks him the in-the-moment question (the phone cannot know his Crisis-features switch offline). A Yes keeps the request, encrypted, and sends it when signal returns. If the server then says he is signed out, he sees: "Not sent: you're signed out on this phone. Please use a number above now." (`ticketSignedOut`, new, unsigned). Is asking him again offline right, even when his switch was on? Are the words right?
3. Unassessed tickets (no tier) sort after Tier 2 and 3 in the expert's queue and are not counted on its line (L301). Should they count, or sort higher?
4. Whether checking the queue by hand (no SMS or call goes out until a paid provider is approved; a professional who turned alerts on for his phone gets one there, but none when our key is missing) is acceptable beyond a synthetic demo.
5. **#44 the care thread (A1-13).** A man's own consented Tier-1 "I'm not safe" opens a thread; the claiming expert reads it (with a reason, logged) and answers. Loop 1 is server-only, with NO member-facing copy yet, and no AI or lexicon on any message. 'Seen by a counsellor' is NOT built. For you: is a one-to-one thread with the on-call expert the right shape for a man in a Tier-1 moment, what opening/holding/closing words should it carry, and should the expert see his earlier check-ins or ticket text in it? All of its wording, when written, is unsigned until you sign it.

## 4. Privacy facts for the clinician and the lawyer together

- A heavy check-in writes a ticket row and an audit pair, so anyone who can read those knows the mood was an escalating one (L303). This is by design (the human queue must see it).
