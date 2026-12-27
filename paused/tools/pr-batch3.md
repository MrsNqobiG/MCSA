**Not a request to merge until every check is green and it has been read as a whole.** It describes `⟦HEAD⟧`, on top of main with batch 2 in it.

## Limits first

- **Not tried on a real phone.** Test browsers only, on synthetic data.
- **The new lines on staff pages are ⟦COPY-UNREVIEWED⟧** and English only.
- **The new scans, and the Android and macOS jobs, have not run on GitHub before.** No merge waits for them. The Android, macOS and weekly runs start only once these files are on main.
- **Nothing has been created on Render**, and its setup file has never been tried there (L821).
- **Long lists on the staff pages still have no "next" button**; they now say when more is waiting.
- ⟦HOME-SIZE⟧ kB on Home's first visit, limit 140.

## What touches crisis, consent or privacy

- **Staff pages: one rule in front of every staff area (L822).** Before, each page checked for itself, so one that forgot would have been open. None was found open. Help and crisis pages never pass this rule. Who was refused is counted for the audit log.
- **An overloaded server never turns away a post, a check-in or a sign-in (L818).** Any of them can be the first sign that a man is in danger. Operator, 20 Dec: "Never shed posts", "Exempt sign-in routes".
- **The distress queue and the list of reports say how many wait** when they can't show them all, and old declines no longer push a new professional off the list (L791, L794).
- **Builders' notes no longer travel to his phone (L1090).** It changes what the help pages load, not what they do. The operator allowed this one by name.
- **Joining can be closed while only made-up data is allowed (`DATA_MODE`, L821).** Help, help requests and signing in never look at it.
- **A clean server stop waits for the notice of a new message or challenge (L788).**

No database changes, no new dependency in the app.

## Checks and tools

- **The speed test on the way to the help numbers runs by itself (L890)** already, since batch 1. This batch waits again until the browser has reported the tap (L850, L898). The limit stays 200 ms.
- **CI's last gate names every step that must succeed** instead of counting them (L786).
- **What a log-out leaves behind is asked of the phone's stores themselves**, with one check in place of two (L792, L881, L896).
- **Two free scanners, pinned by hash** (Semgrep and OSV-Scanner, L820). Operator, 7 and 8 Dec: "yes to them all"; macOS "manual only".
- **Many more tests of the rules for messages, reports, sign-in and help requests**, and new scores for how well the tests catch planted faults (L787 to L810, L824 to L828, L873 to L877).
- **Record only:** the operator's answers from 22 Nov to 26 Dec that main lacked, word for word (L816, L817). It names what is not built yet.

⟦CHECKS⟧
