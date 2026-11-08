# Reference audit: "Build and Deploy: TWITTER clone" (Code With Antonio), for Firesides, the Majita wall and crew huddles (7 Nov 2026)

**Operator (7 Nov):** use this video as the reference for the chat-style interfaces (Firesides, huddles). Keep what improves the build, leave what doesn't, and improve on its weaknesses.

**Source:** [Code With Antonio, "Build and Deploy: TWITTER clone with React, Tailwind, Next, Prisma, Mongo, NextAuth & Vercel (2023)"](https://www.youtube.com/watch?v=ytkG7RT6SvU), published 10 Mar 2023. The operator supplied the page text with its transcript.

## Limits (read first)
- **I didn't read the full 4.5-hour transcript.** I read the description, the chapter list, the pinned fixes in the comments, and searched the transcript for the parts that matter (data model, loading, toasts, uploads, follows, likes, notifications). Details outside those searches are not covered.
- **It's a Twitter-style feed, not a chat app.** It has no live messaging, no rooms and no real-time updates; new posts appear after a refetch. So it fits **the Majita wall and Fireside threads** well, and **live crew huddles** not at all.
- **It's from 2023.** Its own pinned comments say newer Next.js and NextAuth versions break parts of it (sign-in sessions, unfollow).
- **Nothing here is decided.** Where a "take" row touches a canonical decision, the canonical file wins.

## Take (the pattern, rebuilt in SvelteKit, never its code)
| From the video | How MCSA uses it | Fits |
|---|---|---|
| Composer at the top of the feed; post card (avatar, handle, time, text, actions); post page with its replies underneath | Majita wall and Fireside threads: the post card is C12; the composer sits under the room header | C12; "replies" everywhere (25 Oct) |
| Sign-in opens in a modal when you try to post, like or follow | Ask for the account only when he posts, books or joins (24 Oct). Help stays outside every modal and gate. | "Ask when it helps him" |
| Refetch the list after writing (SWR `mutate`) | Show his post at once as "Saved on this phone, not sent yet", then the ticks as it sends. Never claim "sent" before the server confirms. | C07 and the WhatsApp tick model (7 Nov) |
| Notifications page plus an unread dot that clears when opened (`hasNotification`) | A batched unread badge; neutral text on the lock screen; quiet hours | C28, C38 |
| Relative times ("5 minutes ago") | The browser's own `Intl.RelativeTimeFormat` in five languages; no date library | no new dependency |
| Deleting a user also deletes their posts (cascade) | "Delete any time", plus his data download | 24 Oct "data is his" |
| A responsive three-column layout that collapses on phones | Mobile-first; the bottom nav on phones; staff screens widen on a laptop | 6 Nov mobile-first |

## Leave (it would harm MCSA or breaks a decision)
| In the video | Why we leave it |
|---|---|
| Follow and follower counts on profiles; a "following" feed | Public popularity numbers rank men. MCSA connects men through crews, Firesides and "Can we talk?" requests, never followers. |
| Like buttons with public counts | Reaction counts are hidden by default (25 Oct). Reactions are text-only stickers until the art arrives. |
| Profile, cover and post images uploaded as base64 and stored in the database | No photos from men (avatars are described and generated). Base64 in the database bloats data for cheap phones. |
| Email and password sign-in (NextAuth credentials, bcrypt) | MCSA is pseudonymous, with its own auth already built (passkeys, PIN, argon2). |
| `react-spinners` loaders, "Something went wrong" toasts | 7 Nov rules: no spinner without words; errors say what failed and whether his words are safe. |
| Liked and following IDs stored as arrays inside documents (MongoDB) | Our six Postgres stores use proper tables with access rules. Arrays inside documents leak who liked or followed whom. |
| React, Next.js, Prisma, MongoDB, Vercel | Stack stays SvelteKit and Postgres. Any new package is a §12.3 stop; Vercel would be a §12.2 stop. |
| Loading every post at once | Firesides have natural end points ("You're up to date"), with no infinite feed (24 Oct). |

## Improve on its weaknesses (what MCSA needs and the video lacks)
1. **Safety in every room:**
   - Help is the first focusable element in every room and thread.
   - The heavy-words card appears before a heavy post is sent (C32).
   - Anger or harm-at-home posts are held for a person to check (19 Oct).
   - Block works everywhere; report sits behind one "Block or report" link.
   - "Ask for a second look" handles appeals.
   - The video has none of these.
2. **Offline and slow networks:**
   - Posts queue on the phone, with the clock, then ticks.
   - The queue order is crisis, then consent, then check-in.
   - Drafts survive closing the app.
   - The video needs a live connection for everything.
3. **Moderation tools:** room rules, pins and auto-rules (shape or hold a post, never remove it); a typed reason per queue per shift; edit history visible to staff only.
4. **Privacy:**
   - Search skips crews, messages and sensitive Firesides.
   - The DM header says "Met in a Fireside" without naming it.
   - DMs open only after "Can we talk?".
5. **Accessibility and language:**
   - Icon buttons get labels.
   - Read-aloud on every post.
   - Five languages, with incomplete ones marked "· EN".
   - 44 px tap targets.
6. **Input safety:** validate every request (zod, already in the repo), use the shared rate limits, and log to the audit chain. The video's API routes only check the session.
7. **Crew huddles are not in the video.** They need a live, scheduled room:
   - **OPEN design:** text-first live updates (server-sent events or polling, no new package), audio later (owncast, §12.2).
   - It must handle a dropped connection honestly ("You're offline; your messages will send when you're back").

## How Claude Code uses this
- As a **layout and flow reference** for the post card, composer, thread page, notifications list and sign-in modal only.
- Build in SvelteKit with the repo's components and tokens. No code or packages from the video.
- Test the "improve" items first where they touch safety (Help, heavy-words card, held posts, block): each test-first, under the crisis rules.
