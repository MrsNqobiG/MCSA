## First: fix last round's work

1. **SECURITY.md:** remove `hoezit@mcsa.space`. The operator has not confirmed that address in the record. Put `⟦OPEN-OPERATOR: security contact address⟧` in its place, and make `tests/unit/security-md.test.ts` check for the placeholder.
2. **config/better-man.v0.json:** some steps are not in the cited reports. Mark each of these `⟦NEEDS-SOURCE⟧ ⟦CLINICIAN-UNSIGNED⟧`, or cut it:
   - alcohol-doorway step 3 (the withdrawal warning);
   - know-the-signs step 4 ("two or more… last few weeks"). Thresholds belong to the clinician;
   - panic-first-aid step 3 (grounding). The gaps report says grounding is not yet evidence-based, so it must not sit under "Evidence: Moderate";
   - in sleep-better: "roughly 20 minutes", "cut caffeine", and the snoring/gasping line.
   - The Coping Toolkit spec says sleep-hygiene tips are never offered on their own.
   - (Claude will commit the two research reports into `docs/research/` so the citations resolve. You don't need to do that.)
3. **S1 Settings language line:** put back "Help page always shows all three". It was true: the crisis card carries English, isiZulu and isiXhosa. Keep your new line as well. Correct the note in `docs/design/design-psych-audit-2026-12-08.md` §2 item 4.
4. **src/routes/grootman/+page.svelte line 3:** remove "25 Nov quality gate" from the comment. No such record exists. The copy change itself is fine.
5. **Type errors:** delete the `// @ts-expect-error` lines above the `directory-filter.js` import in `src/routes/directory/+page.server.ts` and in `tests/unit/directory-filter.test.ts`. In that test, type the fixture records so that `status` is the literal union (`'human-verified' | 'auto-accepted' | 'dead'`), for example with `as const` or a typed array. In `src/lib/mockup-runtime/wire.js`, the new copy lookup indexes by a plain string. Cast the key, for example `/** @type {keyof typeof COPY} */`.
6. **tests/unit/native-look-complete.test.ts:** this fails on your own comment, which quotes the removed phrases. Reword the comment so it doesn't contain them.
7. **RoomsScreen "Start a room":** stop clicking another component's button with `document.querySelector(...).click()`. That button only exists in some states, so the tap silently does nothing in the others. Call a function the host passes in instead (for example `v.startFireside`), and say in your notes that the host needs it wired.
8. **RoomsScreen empty state:** show "Nothing matches" only when there is a search query, as DmListScreen already does.
9. **Key every filtered list:** `{#each threads as d (d.id)}`, `{#each tiles as r, i (r.id ?? r.name)}`, `{#each rows as r (r.id ?? r.title)}`.
10. **AccessSettings:** restore `overflow-y: auto` on `.access`. Replace the hard-coded `"DM Sans", system-ui` with the font token.
11. **Directory filter:** cap each query value at 64 characters, and reset to `''` any value that isn't in its published list (this is the schema at the boundary, CLAUDE.md §4).

## Then: the six decisions: six decisions the operator made today (12 Dec), now buildable

The operator's words were: "Yes, all six".

1. **A13 Brotherhood map:** counts per province only. No pins, small counts hidden (threshold in config, marked `⟦CLINICIAN-UNSIGNED⟧`), and only men who opted in are counted.
2. **A4 Home feed:** real posts only. Demo posts appear only in demo mode, behind the DEMO DATA chip.
3. **A5 Composer feeling pick:** sent only when health-data consent is on, and stored in the clinical store. With consent off, the pick is hidden. It is not shown greyed out, because consent gates data use and never pressures.
4. **A25 My grootman (§12.6 approved on these terms):** the mentor sees nothing clinical and never handles a crisis alone. Every worried message carries "Get help now" (NODE A14 → A7). Mentor copy stays plain where it touches worry.
5. **E5 Session thread:** a plain, text-only chat between a man and the expert he booked. No stickers from experts. Stored protected. Experts' copy is plain, not kasi.
6. **A16 promise:** "men who blocked you never appear" must be true everywhere. Today `feed.ts` filters `dm_blocks` only on `visibility='trusted'`, so it must filter blocked authors for every visibility, in the feed and in rooms. Write a Tier-1-style test for it.

Then **D3 Escalation:** build it, with its wording marked `⟦CLINICIAN-UNSIGNED⟧`. Abuse and distress stay in separate queues.

