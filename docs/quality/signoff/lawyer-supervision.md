# For the lawyer: another professional may read a conversation (F267, 26 Dec 2026)

*Nothing here is signed. A reasoned engineering reading, not legal advice. The consent words in the app, and their version, have not changed: that waits for you.*

| # | What the build does | Where | Question for you |
|---|---|---|---|
| 1 | A professional who talks to a man after a help request can flag that one conversation. One other professional, the clinical lead, may then open it after writing why. The man's name is not shown, but his words are. | `src/lib/server/supervision.ts`; `mayBeSupervised` in `src/lib/server/care.ts` | Does the consent he gave for crisis support cover this second reader? If not, must he agree each time, or once before? |
| 2 | He reads that it can happen on "Who has seen your record", and each opening is listed there. He is not told on the consent screen yet. | `src/routes/privacy/access/+page.svelte` | Is that enough before it happens, or must it stand in the consent words? |
| 3 | **Draft line for the consent words, not in the app:** "If the professional who talks to you asks for help, another professional who supervises him may read what you two wrote. Your name is not shown to him. You can see each time it happened." | not built | Approve, change or refuse this line. A yes needs a new consent version, and men who agreed before must be asked again. |
| 4 | He can stop the messages; nobody can open that conversation for supervision after that. | `closeThread` | Is that a good enough way to say no to the second reader, or does he need his own choice for it? |

Nobody holds the job today: the operator has not named the clinical lead, so no conversation can be opened this way.
