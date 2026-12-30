# For the lawyer: words that can no longer be opened (L942, 28 Dec 2026)

*Nothing here is signed. Each row says what the build does today, where, and the question. A reasoned engineering reading, not legal advice.*

What men write is stored encrypted. If a key is lost or a stored value is damaged, some words can't be opened. "Lost for good" means that a named person tried every key and wrote down that none opens them.

| # | What the build does | Where | Question for you |
|---|---|---|---|
| 1 | Nothing is deleted. Words that are lost for good stay stored until the man or the normal rules remove them. | `config/field-values-lost.v0.json` | May they be deleted, and must the man be told first? |
| 2 | When he asks for his own file, each such entry says that it could not be opened, and one line counts them: lost for good, or not opened now. | `src/lib/server/rights.ts` | Is that line enough for his right to see what we hold? |
| 3 | A man whose note to the team is lost is told in one line, only when an admin presses the button. A man whose other words are lost is told nothing on his own phone until he opens that page. | `/admin/contact` | Must he be told of every loss, in which words, and may we write "the fault is on our side"? |
| 4 | No breach pack is opened for a lost key. One is opened when a key may have been seen by someone else. | `docs/runbooks/breach.md` | Is losing the words a security compromise that must be reported? |
| 5 | The record of a lost value holds a SHA-256 fingerprint of the stored (encrypted) bytes, the kind of field, the date and the name or role of who recorded it. The repository that holds it is public today. | `config/field-values-lost.v0.json` | May the fingerprint and that name stand in a public file? |
| 6 | If the live database is lost and only an old backup is left, men who left since are back in it, and so are blocks and withdrawn consents as they were that day. The runbook keeps the app closed until a named person decides in writing. | `docs/runbooks/field-key-rotation.md`, "Retired keys and backups" | May it open at all, who may decide, and what must be done first? |
| 7 | An old backup stays readable with the key of its time. After a key leak the runbook says to delete old backups as soon as the retention rules allow. | the same page, "If a key leaked" | How soon must they go, against how long they must be kept? |
| 8 | A planned key change opens and re-seals every stored value by machine. Nobody sees one. It is logged, and raises an alert each time. | `tools/rekey-fields.mjs` | Must the privacy notice name it, and is a question to a professional covered by the consent it was sent under? |

The operator decides who to ask; the build will change whatever you say, test first.
