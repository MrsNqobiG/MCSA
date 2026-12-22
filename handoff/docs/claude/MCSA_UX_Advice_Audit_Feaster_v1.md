# MCSA UX advice audit — "These 12 Mistakes Make Your App Feel CHEAP" (7 Nov 2026)

**Source:** Wyatt Feaster, YouTube, 3 Nov 2026 ([video](https://www.youtube.com/watch?v=q4TdOOkCDbw)). The transcript was supplied by the operator.

## Limits
- I worked from the transcript only, so I haven't seen the on-screen examples.
- The video is opinion. It cites no sources, including its claim that uncertain waits feel longer.
- It is sponsored by Mobbin (a design-reference library). We don't use Mobbin.
- The "Manus build" notes describe the separate prototype measured on 6–7 Nov (mcsaapp and mcsaapp (2)), before Manus moved into the repo.
- The WhatsApp tick meanings come from secondary explainers ([Android Authority](https://androidauthority.com/whatsapp-checkmarks-3077273), [Panda Security](https://www.pandasecurity.com/en/mediacenter/whatsapp-check-marks/)), not WhatsApp's own help page.

## The 12 points against MCSA

| # | Video's point | MCSA before 7 Nov | Decision (7 Nov) |
|---|---|---|---|
| 1 | Legal line above the main button | POPIA consent and the 18+ check exist; no Terms line | **Operator: yes, at joining.** C47, UNSIGNED until the lawyer drafts the Terms. Never on Help or crisis screens, and never in front of a Help route. |
| 2 | A way out of empty states | C17 (what's missing, why, one next step); no-crew-match waitlist, browse and "Start one" | Covered. C17 adds "never a dead end". |
| 3 | Helper text | R17: no help text needed for top tasks; wall-composer and share-card "who sees it" lines | **R17 clarified:** one line may say who will see something or what happens next, never how to use a screen. |
| 4 | Success states | C07 status line; 25 Oct "after-action confirmations only for Block" | **Operator:** that line means dialogs only. Every action gets an honest success state, **plus the WhatsApp tick model** for send status (C07). |
| 5 | Specific errors | H17 (plain sorry, never blaming him); the event-code error is specific | C48. Manus build: "We could not load this moment" is too generic. |
| 6 | Explanatory loaders | **LOCKED:** staged loaders only on celebrations | Honest status text and real-layout skeletons only; no fake progress. Help never shows a loader (the Manus /help showed "Opening help…"). |
| 7 | Don't ask for known information | Saved call-back number, last pro pre-picked, account only when needed | Covered. Remembered on his phone where possible, wiped at log-out. |
| 8 | Matching icons | No rule | **T5:** one set, one stroke width, outline, filled only when active, always labelled, no tinted blobs. |
| 9 | Clear button words | H17 courtesy; "one word per idea" | **C15:** buttons name the action. Manus build: "Make it small ↗" is vague. "Call now" stands. |
| 10 | Permissions before value | "Ask when it helps him" (24 Oct); area and location only when useful | Covered. |
| 11 | "Clear all filters" | Inbox has 3 single-choice filters | Any screen with two or more filters gets "Clear filters" (directory, staff queues). |
| 12 | Don't truncate important text | Crisis lines wrap; phone-mode trade-off shown | **Never cut off:** crisis lines and numbers, a pro's council and registration number, consent and privacy text, the trade-off, "Free to you". Previews get "Show more". |

## The WhatsApp tick model, as adopted

| State | WhatsApp | MCSA |
|---|---|---|
| Not sent yet | clock | clock, with "Saved on this phone, not sent yet" (C07) |
| Sent | one grey tick | one tick: our server has it |
| Delivered | two grey ticks | two ticks, only where we can know it reached his phone |
| Read | two blue ticks | two ticks **plus a "Read" label and screen-reader text** (colour never carries meaning alone); only where read receipts apply (DMs, two-way, on by default, 19 Oct) |

**Notes (Claude's, not decided):**
- We copy the model, not WhatsApp's artwork or branding.
- No delivered or read status for check-ins, the journal or Plans.
- On the crisis path, "Sent to the on-call team" shows only after the server confirms. "Seen by a counsellor" is **OPEN for the clinician**. The numbers stay on top.

## Docs updated
- `MCSA_CANONICAL_DECISIONS.md`: new section "7 Nov — Details that leave no doubt", plus an in-place clarification note on the 25 Oct confirmations line.
- `MCSA_Screens_U2_Components.md`: C07, C15, C17 and C19 changed; T5, C47 and C48 added; T1 and T2 marked superseded (6 Nov).
- `MCSA_UI_Build_Prompt_v1.md`: new section "Details that leave no doubt (7 Nov decision)".
- Manus pack `00_README_for_Manus.md`: the new rules added.

## Not updated (and why)
- **`MCSA_Screens_List_v1.md` (612 entries):** the canonical file wins over it. Changing each affected entry (every screen that uses C07, C15 or C19) is a full pass of its own.
- **The repo's `CLAUDE.md`:** no repo edits without the operator's go-ahead. Its visual bullet also still needs the 6 Nov rewrite.
- **Hospitality Standard:** no new H-rule was created; the canonical file holds these rules.
