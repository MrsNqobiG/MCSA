# MCSA screens list — U2 component catalogue (1 Nov 2026; updated 7 Nov)


**7 Nov update:** T1 and T2 are superseded for the app by the 6 Nov front-end decision (dark warm theme by default with a light option; the website's typefaces; help and crisis screens stay plain). The "no doubt" rules of 7 Nov change C07, C15, C17 and C19, and add T5, C47 and C48. Source: `MCSA_CANONICAL_DECISIONS.md`, "6 Nov — Front-end look" and "7 Nov — Details that leave no doubt".
Names are proposals (the repo has 3 Svelte components today). "Used on" is filled journey by journey.

| ID | Component | What it does | States / variants | Rules | Source |
|---|---|---|---|---|---|
| T1 | Colour tokens *[superseded 6 Nov for the app: dark warm theme by default, light option; help/crisis screens plain, high contrast]* | White + brown system: page white; paper #F0E8DE (as built); brown chrome; muted #6C513E, line #80634A, accent #846241; mood colours inside the avatar exception | light only (no dark surfaces) | colour never carries meaning alone | Design System v3; §9 D-05, D-13 (accepted 31 Oct); Δ200 |
| T2 | Type scale *[superseded 6 Nov for the app: the website's typefaces, licence-checked; help/crisis screens use the phone's own fonts]* | One font family; rem scale with a 13 px floor | read-aloud, larger text (N31) | one family, one scale | Δ012; §9 D-08 |
| T3 | Spacing scale | Golden-ratio rem steps 3xs 0.236 … 2xl 6.854; closer relationship = closer spacing (R16) | text-box trimming where supported | no raw pixel spacing (build audit); /help gets its own reviewed unit | Δ167; Spacing System v1 |
| T4 | Radius and motion | One radius set; one motion style; CSS/SVG first; Rive for celebrations only | reduced motion; calm screen | nothing flashes more than 3 times a second | Δ012, Δ040 |
| T5 | Icon set | One icon set for the whole app (7 Nov) | outline; filled only for the active tab | one stroke width; every icon has a text label or accessible name; no tinted blobs behind icons | canonical 7 Nov |
| C01 | App shell | Holds top bar, content and bottom nav; safe areas | signed out / signed in / staff | Help reachable in 3 taps or fewer from every screen (LOCKED) | Inventory v1 §0; Inventory v2 "Main menu" |
| C02 | Bottom nav (men) | Majita · Better Man · Help · Settings · Profile | active tab; badge (C28) | Help is first in focus order | Inventory v2 "Main menu (men)" |
| C03 | Help route | "I need help now" link, first focusable element; opens /help; works offline and with JavaScript off | focus-visible; offline | never behind an account, consent or PIN; first in focus order on every screen (its visual position follows each layout) | X-01, X-34; HelpLink.svelte [B] |
| C04 | Top bar | Screen title, back control, up to two actions (e.g. inbox icon in the Majita header) | root (no back) / child | one word per idea ("replies", "Fireside") | Inventory v1 §0; Δ081, Δ215 |
| C05 | Back control | Returns to the previous screen | — | on every non-root screen | X-02 [B] |
| C06 | PIN lock and quick exit | Quick exit to a neutral screen; PIN on open/return | PIN set / not set; duress PIN (Settings) | never on the help card; joining offers only quick exit and the PIN once | X-31; Δ066 |
| C07 | Status line and send ticks | "No signal — N saved on this phone, not sent yet" / "Sending…" / "All sent"; per message, the WhatsApp tick model (7 Nov): clock = saved on this phone, not sent yet; one tick = sent (server has it); two ticks = delivered (only where we can know); two ticks + "Read" = read (only where read receipts apply) | offline, queued, sending, sent, lie-fi; saved / sent / delivered / read | queue order crisis → consent → check-in; colour never alone ("Read" also has a word, a different mark and screen-reader text); no delivered/read for check-ins, journal or Plans; crisis request shows "Sent to the on-call team" only after the server confirms, "Seen by a counsellor" OPEN (clinician); numbers stay on top | X-03, N79, X-05; canonical 20 Oct; canonical 7 Nov |
| C08 | DEMO DATA badge | Marks synthetic content | demo only | never present a stub as real | X-28 [B] |
| C09 | Staff banners | Staff status strip; practice marker; unsigned-clinical-rules banner | on shift / off; practice; unsigned | staff surfaces only | X-24, X-30, X-23 [B] |
| C10 | Phone mode indicator | Shows saver/standard mode and what it changes | saver, standard, low battery | — | X-07, N113 |
| C11 | Card | Surface for grouped content | default, selected, disabled | spacing per T3 | Design System v3 form language |
| C12 | Post card | Avatar chip, handle, text, stickers, replies, actions | own / others; held for a moderator; edited; reaction counts hidden by default | "replies" everywhere; counts hidden unless the author shows them | A4, N8; Δ081, Δ133 |
| C13 | Avatar chip | His described avatar and handle | offline placeholder art (C27) | no photos from men | A3, X-33 |
| C14 | Chips and filters | Language chips, inbox filters, reason chips | selected / not; none pre-picked where decided | no default where the decision says none | A0; Δ083, Δ102 |
| C15 | Buttons | Primary, secondary, text; one primary action per screen | enabled, busy, disabled | "Not now" as prominent as the offer where decided; courtesy per H17; the label names the action it takes, warmth goes in headings and body (7 Nov); "Call now" on the help path stands | Δ054, Δ174; canonical 7 Nov |
| C16 | List row | One item in a list with optional trailing action | — | — | Inventory v2 (lists throughout) |
| C17 | Empty state | Says what is missing, why, and one next step | per list | honest, no fake content; never a dead end: always one way out (7 Nov) | N85 [B some]; canonical 7 Nov |
| C18 | Bottom sheet | Short choices or explanations over the current screen | — | inherits the parent screen's Help route | N9, MS-06, MJ-29 |
| C19 | Toast and confirmation | What happened + is it safe + what next | success, failure, undo window | after-action confirmations only for Block (dialogs only, clarified 7 Nov); every action still gets a short, honest success state; no staged or fake progress (staged loaders only on celebrations, LOCKED); no spinner without words | X-21; Hospitality H2; Δ060; canonical 7 Nov |
| C20 | Protective confirmation | A second step before a protective or irreversible action | — | list: delete, block, leaving a Net, location share, posting a mood publicly (Simplicity brief); also unblock, study withdrawal, sending edit history, account deletion re-confirm | Δ070, Δ104, Δ112, Δ120, Δ199; Simplicity brief |
| C21 | Read-aloud control | Reads any text block aloud | playing / paused / unavailable language | phone voices first; nothing sent to a server | X-17; Non-LLM register §13 |
| C22 | Voice input + first-use notice | Speak instead of type; one shared first-use notice | first use / later | speech-to-text only transcribes | X-18; Δ036 |
| C23 | Language switcher | Five languages; incomplete marked "· EN" | — | one shared picker (ST-04) | X-16, ST-04; Δ036 |
| C24 | "Did that help?" sheet | Yes / A bit / Not really; one tap; skippable | after lessons, Firesides, tools, Net calls (next day) | never in a crisis or after help; bookings use "How was it?" | X-22; Δ119 |
| C25 | Consent receipt | Record of what he agreed to and when | — | — | X-25 |
| C26 | Not-an-emergency notice | States MCSA is not an emergency or medical service | — | — | X-26 |
| C27 | Offline placeholder art | Coloured circles or initials when pictures are not saved | — | — | X-33 |
| C28 | Notification badge | Batched unread count | — | batched, no streak pressure | X-20 [B] |
| C29 | Crisis numbers block | "Right now" lines by label from crisis-lines.json; one tap dials; big number + Copy number; checked date and source; cached "Listen" audio | checked / "not yet checked" | numbers never typed by hand; on crisis-routing screens (A8, /help, A7, N20, N21, HP-03, HP-04, MJ-03, HP-13) the numbers come first; elsewhere they stay visible on the screen; built alone, test-first | A8, /help, HP-01; Δ096, Δ097, Δ195 |
| C30 | "Talk to a human now" | Raises the counsellor request at once (merged ask) | sent / saved on phone / no counsellor free → numbers | numbers stay on top; a person answers | A7, N20; Δ056, Δ098 |
| C31 | Heavy-day help card | Numbers, his Net, "Breathe with me (2 min)" below them | first heavy check-in variant (face notice line below) | numbers never move below the notice | MJ-03, HP-13; Δ053, Δ074 |
| C32 | Heavy-words card | On-phone pre-sort notice before posting | — | one true clinician-signed line (UNSIGNED) | MJ-07, MS-11; Δ079, Δ181 |
| C33 | Today card | His next step and anything waiting on him; grootman variant "Your mentees" | empty, items, offline cached | opens first on Majita | Δ035, Δ055, Δ061 |
| C34 | Encouragement line | A short hand-written line after a loss, a heavy check-in (after the help card), or a quiet spell | switched off in Settings (heavy follow-up stays) | clinician-signed for the heavy line; no line after every huddle | Δ127, Δ146 |
| C35 | Suggestion card | One suggestion with "because you…" and an easy dismiss | shown once | from his own actions only; never guesses his state | Δ031, Δ136 |
| C36 | Tour stop overlay | One light line per stop; he taps Next | stop n of ≤5; replay one stop | never covers Help; real screens only; no timers | Δ173, Δ183 |
| C37 | Automation first-time ask | Asks the first time, then runs with an off switch | asked / on / off | human-only list never automated | Δ044, Δ050 |
| C38 | Notification types | Neutral lock-screen text; quiet hours; crew "missed you" nudge (mutable) | push, SMS, in-app | nothing private on the lock screen; no "about to break" alerts | X-14, MS-27; Δ034, Δ048 |
| C39 | Face scale | Five faces, no default; each mood shows a word or face as well as colour | first check-in variant with mood-ring line | A/B tests never on it | A9; Δ073, Δ200, Δ011 |
| C40 | Share card | Privacy-safe card shared by his tap; says who will see it | wins, milestones, help/tool experience, awards | nothing posts without his tap; pro never named publicly | Δ147, Δ163, Δ177, Δ185 |
| C41 | Celebration moment | Staged loader and animation for real wins only | reduced motion / calm screen | only on celebrations; uses real things he did | Δ003, Δ012 |
| C42 | Man Power total | His own total only (opt-in) | off / paused / on | only he sees it; never spent | Δ122, Δ124, Δ186 |
| C43 | Typed-reason prompt (staff) | Asks why before opening sensitive content; logged | once per case / once per queue per shift | every open still logged | PR-08 [B]; Δ063, Δ064, Δ109, Δ115 |
| C44 | Queue item (staff) | One item in a staff queue with age and state | new, claimed, held, overdue | urgency, not arrival, orders distress items | /expert, /review, /moderate [B]; "urgency, not arrival" from S4 4 Sep D2 canvas |
| C45 | Calm shell | Tool frame: Stop and Help always visible, read-aloud, optional sound/haptics, offline | 1 / 2 / 5 minutes (default 2) | no flashing; dizziness line on breathing tools | Δ052, Δ058 |
| C46 | Add to my calendar | Downloads a calendar file; no account link | — | — | Δ147 |
| C47 | Legal line at joining | "By continuing you agree to our Terms of use and Privacy notice", both linked, on the 18+ and POPIA consent step | — | UNSIGNED until the lawyer drafts the Terms; never on /help, crisis screens or the help card, never in front of a Help route | canonical 7 Nov |
| C48 | Error message | Says what failed, whether his words and data are safe, and one next step | inline field error / screen error / offline | never "Something went wrong" alone; plain sorry, never blaming him (H17); on the help path, falls back to the static help card | canonical 7 Nov; H17 |
