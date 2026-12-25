# Every Gemini file and what happened to it (19 Dec 2026)

Generated from the unpacked Gemini replies (review/gemini-2026-12-19 on origin/inbox/gemini-batches-00-28) against this branch's tree. The reason for each file is in the review-group report named on its row.

- not taken — CI topic: 8
- dropped: 334 (one of them cut off mid-file: N116, rebuilt in G12; 56 of them are being rebuilt by Crisis on gemini/crisis-build, operator 20 Dec 2026)
- in branch (reviewed, fixed): 234
- rejected overwrite — git version kept: 6
- not taken — Crisis topic: 102
- total: 684

| File | What happened | Where the reason is |
|---|---|---|
| `.github/workflows/mcsa-verify.yml` | not taken — CI topic | handed to the CI team; six-store files also a §12.5 STOP item |
| `SECURITY.md` | not taken — CI topic | handed to the CI team; six-store files also a §12.5 STOP item |
| `config/prelaunch-gates.v0.json` | not taken — CI topic | handed to the CI team; six-store files also a §12.5 STOP item |
| `docs/DEPLOYMENT_SIX_STORES.md` | not taken — CI topic | handed to the CI team; six-store files also a §12.5 STOP item |
| `docs/INCIDENT_AND_POPIA_RUNBOOK.md` | not taken — CI topic | handed to the CI team; six-store files also a §12.5 STOP item |
| `src/lib/prelaunch-gates.js` | not taken — CI topic | handed to the CI team; six-store files also a §12.5 STOP item |
| `tools/release-readiness.mjs` | not taken — CI topic | handed to the CI team; six-store files also a §12.5 STOP item |
| `tools/verify-six-stores.mjs` | not taken — CI topic | handed to the CI team; six-store files also a §12.5 STOP item |
| `config/admin-workspace.v0.json` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `config/ask-expert.v0.json` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `config/avatar-flow.v0.json` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `config/better-man-core.v0.json` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `config/better-man-more.v0.json` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `config/better-man-tools.v0.json` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `config/better-man.v0.json` | dropped | group E — see review-group-E.md |
| `config/bookings-flow.v0.json` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `config/brotherhood-map.v0.json` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `config/copy-overrides.v0.json` | rejected overwrite — git version kept | group H — see review-group-H.md (§ overwrites) |
| `config/crews-community.v0.json` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `config/firesides-challenges.v0.json` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `config/grootman-workspace.v0.json` | dropped | group F — see review-group-F.md |
| `config/grootman.v0.json` | rejected overwrite — git version kept | group H — see review-group-H.md (§ overwrites) |
| `config/majita-part2.v0.json` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `config/majita.v0.json` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `config/messages-safety.v0.json` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `config/mod-workspace.v0.json` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `config/net.v0.json` | dropped | group C — see review-group-C.md |
| `config/onboarding-part2.v0.json` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `config/onboarding.v0.json` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `config/partners.v0.json` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `config/posts-rally-wins.v0.json` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `config/pro-workspace.v0.json` | dropped | group F — see review-group-F.md |
| `config/profile-settings.v0.json` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `config/public-info.v0.json` | dropped | group H — see review-group-H.md |
| `config/research-workspace.v0.json` | in branch (reviewed, fixed) | group G — see review-group-G.md |
| `config/safety-tools.v0.json` | dropped | group C — see review-group-C.md |
| `config/session-post.v0.json` | dropped | group F — see review-group-F.md |
| `config/session-thread.v0.json` | dropped | group C — see review-group-C.md |
| `config/settings-account.v0.json` | in branch (reviewed, fixed) | group D — see review-group-D.md |
| `config/settings-privacy.v0.json` | in branch (reviewed, fixed) | group D — see review-group-D.md |
| `config/system-resilience.v0.json` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `src/lib/admin-workspace.js` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/lib/ask-expert.js` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/lib/avatar-flow.js` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/lib/better-man-core.js` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/lib/better-man-more.js` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/lib/better-man-tools.js` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/lib/better-man.js` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/lib/block-filter.js` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/lib/bookings-flow.js` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/lib/brotherhood-map.js` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `src/lib/components/BrotherhoodMapPanel.svelte` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `src/lib/components/ComposerGuardHost.svelte` | dropped | group H — see review-group-H.md |
| `src/lib/components/GlobalStatusBar.svelte` | dropped | group H — see review-group-H.md |
| `src/lib/components/HomeTodayHost.svelte` | dropped | group H — see review-group-H.md |
| `src/lib/components/LowBatterySheet.svelte` | dropped | group H — see review-group-H.md |
| `src/lib/components/MessageActionsSheet.svelte` | dropped | group C — see review-group-C.md |
| `src/lib/components/OfflineReadyBanner.svelte` | dropped | group H — see review-group-H.md |
| `src/lib/components/PhoneModeSwitchSheet.svelte` | dropped | group H — see review-group-H.md |
| `src/lib/components/PostActionsSheet.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/lib/components/ReadReceiptsOffSheet.svelte` | dropped | group C — see review-group-C.md |
| `src/lib/components/ReportSheet.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/lib/components/ResearchMicroSurveySheet.svelte` | removed 23 Dec (G46) | no page used it, and it linked to a page that does not exist |
| `src/lib/components/ScoringSheet.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/lib/components/SessionThreadPanel.svelte` | dropped | group C — see review-group-C.md |
| `src/lib/components/TodayCard.svelte` | dropped | group H — see review-group-H.md |
| `src/lib/components/ToolEvidenceSheet.svelte` | dropped | group E — see review-group-E.md |
| `src/lib/components/WelcomeBackBanner.svelte` | dropped | group H — see review-group-H.md |
| `src/lib/composer-feeling.js` | dropped | group B — see review-group-B.md |
| `src/lib/crews-community.js` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/lib/crews-live.js` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/lib/device-wipe.js` | dropped | group H — see review-group-H.md |
| `src/lib/directory-filter.js` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/lib/do-over-milestones.js` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/lib/feed-mode.js` | dropped | group B — see review-group-B.md |
| `src/lib/firesides-challenges.js` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/lib/grootman-workspace.js` | dropped | group F — see review-group-F.md |
| `src/lib/host-navigation.js` | dropped | group H — see review-group-H.md |
| `src/lib/journal-crypto-store.js` | dropped | group H — see review-group-H.md |
| `src/lib/majita-part2.js` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/lib/majita.js` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/lib/messages-notices.js` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/lib/messages-safety.js` | dropped | group C — see review-group-C.md |
| `src/lib/mockup-runtime/wire.js` | rejected overwrite — git version kept | group H — see review-group-H.md (§ overwrites) |
| `src/lib/mod-workspace.js` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/lib/net.js` | dropped | group C — see review-group-C.md |
| `src/lib/offline-queue-store.js` | dropped | group H — see review-group-H.md |
| `src/lib/onboarding-part2.js` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/lib/onboarding.js` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/lib/partners.js` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/lib/phone-mode-runtime.js` | dropped | group H — see review-group-H.md |
| `src/lib/pin-lock.js` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/lib/posts-rally-wins.js` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/lib/pro-workspace.js` | dropped | group F — see review-group-F.md |
| `src/lib/profile-settings.js` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/lib/public-info.js` | dropped | group H — see review-group-H.md |
| `src/lib/research-workspace.js` | in branch (reviewed, fixed) | group G — see review-group-G.md |
| `src/lib/safety-tools.js` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/lib/session-post.js` | dropped | group F — see review-group-F.md |
| `src/lib/session-thread.js` | dropped | group C — see review-group-C.md |
| `src/lib/settings-account.js` | in branch (reviewed, fixed) | group D — see review-group-D.md |
| `src/lib/settings-privacy.js` | in branch (reviewed, fixed) | group D — see review-group-D.md |
| `src/lib/system-resilience.js` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `src/lib/welcome-flow.js` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/lib/welcome-recovery.js` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/+error.svelte` | rejected overwrite — git version kept | group H — see review-group-H.md (§ overwrites) |
| `src/routes/admin/+page.svelte` | rejected overwrite — git version kept; staff pages being rebuilt by Crisis (gemini/crisis-build) | group H — see review-group-H.md (§ overwrites) |
| `src/routes/admin/audit/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/brothers-fund/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/contact/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/content/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/directory/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/events/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/grootman-vetting/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/kill-switches/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/languages/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/legal-gates/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/partners/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/roles/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/sponsors/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/admin/verifiers/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/appeals/new/+page.svelte` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `src/routes/appeals/outcome/+page.svelte` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `src/routes/ask-expert/+page.svelte` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/ask-expert/[id]/+page.svelte` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/ask-expert/mine/+page.svelte` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/ask-expert/sent/+page.svelte` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/avatar/do-over/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/avatar/do-over/result/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/avatar/do-over/vote/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/avatar/gallery/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/avatar/making/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/avatar/pick/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/avatar/scene/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/better-man/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/brothers-fund/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/brothers-fund/status/+page.svelte` | dropped | group E — see review-group-E.md |
| `src/routes/better-man/challenges/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/challenges/[id]/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/challenges/[id]/+page.ts` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/courses/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/courses/[id]/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/courses/[id]/+page.ts` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/courses/[id]/complete/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/courses/[id]/finished/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/courses/[id]/lesson/[lessonId]/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/courses/[id]/lesson/[lessonId]/+page.ts` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/courses/extra/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/downloads/+page.svelte` | dropped | group E — see review-group-E.md |
| `src/routes/better-man/journal/+page.svelte` | dropped | group E — see review-group-E.md |
| `src/routes/better-man/journal/backup/+page.svelte` | dropped | group E — see review-group-E.md |
| `src/routes/better-man/journal/entry/+page.svelte` | dropped | group E — see review-group-E.md |
| `src/routes/better-man/journal/export/+page.svelte` | dropped | group E — see review-group-E.md |
| `src/routes/better-man/journal/privacy/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/journal/share-preview/+page.svelte` | dropped | group E — see review-group-E.md |
| `src/routes/better-man/lookback/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/man-power/terms/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/plans/cosign/choose/+page.svelte` | dropped — cut off mid-file in the Gemini reply; the screen (N116) was built fresh in G12 | BUILD_LEDGER.md G12 |
| `src/routes/better-man/plans/done/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/plans/from-lesson/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/plans/starters/+page.svelte` | dropped | group E — see review-group-E.md |
| `src/routes/better-man/pros/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/resources/+page.svelte` | dropped | group E — see review-group-E.md |
| `src/routes/better-man/talks/+page.svelte` | dropped | group E — see review-group-E.md |
| `src/routes/better-man/tasks/confirm/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/tools/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/tools/[id]/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/tools/[id]/+page.ts` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/tools/[id]/after/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/tools/[id]/evidence/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/tools/is-this-normal/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/better-man/tools/patterns/+page.svelte` | dropped | group E — see review-group-E.md |
| `src/routes/better-man/welcome/+page.svelte` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `src/routes/bookings/+page.svelte` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/bookings/change/+page.svelte` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/bookings/confirm/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/bookings/confirmation/+page.svelte` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/bookings/feedback/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/bookings/first-booking-check/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/bookings/first-questions/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/bookings/refer/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/bookings/reminders/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/bookings/session/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/bookings/sessions/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/bookings/share-details/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/bookings/share/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/bookings/thread/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/bookings/waitlist/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/challenges/[id]/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/challenges/invite/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/challenges/join/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/challenges/leaderboard/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/challenges/new/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/challenges/result/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/challenges/scoring/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/challenges/walkthrough/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/[id]/+layout.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/[id]/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/[id]/awards/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/[id]/awards/suggest/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/[id]/goal/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/[id]/huddle/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/[id]/leave/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/[id]/merge/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/browse/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/charter/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/join/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/crews/start/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/directory/[id]/+page.svelte` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/directory/[id]/+page.ts` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/events/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/events/[id]/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/events/[id]/+page.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/events/[id]/feedback/+page.svelte` | dropped | group B — see review-group-B.md |
| `src/routes/events/[id]/feedback/+page.ts` | dropped | group B — see review-group-B.md |
| `src/routes/events/[id]/rsvp/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/events/[id]/rsvp/+page.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/events/linkups/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/events/linkups/new/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/firesides/better-man-journey/+page.svelte` | dropped | group B — see review-group-B.md |
| `src/routes/firesides/request/+page.server.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/firesides/request/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/firesides/request/schema.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/firesides/ritual/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/firesides/rules/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/firesides/timeout/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/for-family/+page.server.ts` | dropped | group C — see review-group-C.md |
| `src/routes/for-family/+page.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/routes/goodbye/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/grootman/+page.svelte` | rejected overwrite — git version kept | group H — see review-group-H.md (§ overwrites) |
| `src/routes/grootman/apply/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/availability/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/awards/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/crew-guide/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/crew-guide/goal/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/crew-guide/handover/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/crew-guide/linkups/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/crew-guide/moves/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/crew-guide/reachout/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/crew-guide/rota/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/mentee/[handle]/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/mentee/[handle]/+page.ts` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/request/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/support/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/tasks/new/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/grootman/training/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/hub/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/lock/pin/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/lock/unlock/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/majita/map/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/majita/new-brothers/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/majita/week/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/messages/[id]/delete-thread/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/[id]/delete/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/[id]/edit/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/[id]/info/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/lock-preview/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/locked/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/mute/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/notices/+page.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/routes/messages/notices/decision/+page.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/routes/messages/notifications-ask/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/read-receipts/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/request/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/request/outcome/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/request/received/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/request/sent/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/why/+page.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/routes/messages/worried/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/messages/worried/sent/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/milestones/[id]/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/milestones/[id]/+page.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/mod/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/appeals/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/appeals/[id]/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/appeals/[id]/+page.ts` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/audit/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/crews/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/dm-history/[id]/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/dm-history/[id]/+page.ts` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/held/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/pro-concerns/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/reports/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | see README |
| `src/routes/mod/reports/[id]/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | see README |
| `src/routes/mod/reports/[id]/+page.ts` | dropped — being rebuilt by Crisis (gemini/crisis-build) | see README |
| `src/routes/mod/rituals/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/rooms/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/scams/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/timeouts/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/wellbeing/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/mod/words/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/net/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/net/call/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/net/call/status/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/net/incoming/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/net/invite/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/net/invite/received/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/net/leave/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/partners/+page.svelte` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/partners/[id]/+page.svelte` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/partners/[id]/+page.ts` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/pass-it-down/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/posts/[id]/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/posts/[id]/+page.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/posts/[id]/delete/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/posts/[id]/delete/+page.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/posts/[id]/edit/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/posts/[id]/edit/+page.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/posts/held/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/posts/report/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/pro/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/access-requests/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/apply/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/ask-expert/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/authoring/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/availability/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/bookings/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/care-queue/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/care-queue/[id]/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/care-queue/[id]/+page.ts` | dropped | group F — see review-group-F.md |
| `src/routes/pro/payouts/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/profile/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/sessions/[id]/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/sessions/[id]/+page.ts` | dropped | group F — see review-group-F.md |
| `src/routes/pro/sessions/[id]/notes/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/sessions/[id]/notes/+page.ts` | dropped | group F — see review-group-F.md |
| `src/routes/pro/supervision/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/tasks/new/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/trends/[handle]/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/pro/trends/[handle]/+page.ts` | dropped | group F — see review-group-F.md |
| `src/routes/profile/avatar/+page.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/routes/profile/awards/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/profile/awards/results/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/profile/awards/vote/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/profile/days/+page.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/routes/profile/edit/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/profile/grootman/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/profile/man-power/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/profile/man-power/how/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/profile/milestones/+page.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/routes/profile/preview/+page.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/routes/profile/pros/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/public/accessibility/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/clinical-boundaries/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/conference/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/faq/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/for-partners/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/for-professionals/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/for-sponsors/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/funding/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/glossary/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/guidelines/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/impact/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/press/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/privacy/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/safety-charter/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/security/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/public/terms/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/rally/confirm/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/rally/request/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/recover/cant-get-in/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/research/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/research/ai-gate/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/research/custodian-keys/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/research/exports/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/research/impact/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/research/micro-surveys/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/research/mood-ab-lock/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/research/releases/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/research/studies/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/research/studies/new/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/research/tier-a/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/research/unlink/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group G — see review-group-G.md |
| `src/routes/safety/block/+page.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `src/routes/safety/block/crew-mate/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/safety/report-sent/+page.svelte` | dropped | group C — see review-group-C.md |
| `src/routes/session-expired/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/settings/about/+page.svelte` | in branch (reviewed, fixed) | group D — see review-group-D.md |
| `src/routes/settings/access-log/+page.server.ts` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group D — see review-group-D.md |
| `src/routes/settings/access-log/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group D — see review-group-D.md |
| `src/routes/settings/accessibility/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/app-icon/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/area/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/backup/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/blocked/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/blocked/unblock/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/contact/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/dead-zone/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/delete-account/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group D — see review-group-D.md |
| `src/routes/settings/delete-account/pending/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group D — see review-group-D.md |
| `src/routes/settings/devices/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/download-data/+page.svelte` | in branch (reviewed, fixed) | group D — see review-group-D.md |
| `src/routes/settings/language/+page.svelte` | in branch (reviewed, fixed) | group D — see review-group-D.md |
| `src/routes/settings/logout/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/low-battery/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/messages-privacy/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/mood-map/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/mood-ring/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/notifications/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/passphrase/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/phone-mode/+page.svelte` | in branch (reviewed, fixed) | group D — see review-group-D.md |
| `src/routes/settings/phone-mode/fine-tune/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/pin-exit/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/receipts/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group D — see review-group-D.md |
| `src/routes/settings/receipts/[id]/+page.svelte` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group D — see review-group-D.md |
| `src/routes/settings/receipts/[id]/+page.ts` | dropped — being rebuilt by Crisis (gemini/crisis-build) | group D — see review-group-D.md |
| `src/routes/settings/research/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/research/impact/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/research/leave/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/research/prompt/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/shared-details/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/shared-phone/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/sms-reminders/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/settings/sponsor-code/+page.svelte` | dropped | group D — see review-group-D.md |
| `src/routes/shoutouts/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/shoutouts/new/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/sponsor/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/sponsor/brothers-fund/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/sponsor/impact/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/sponsor/pool/+page.svelte` | dropped | group F — see review-group-F.md |
| `src/routes/system/account-locked/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/cookies-storage/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/data-saver/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/error/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/maintenance/+page.svelte` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `src/routes/system/no-permission/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/not-found/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/offline-queue/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/rate-limited/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/security-verify/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/service-status/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/storage-cleared/+page.svelte` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `src/routes/system/sync-conflict/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/unsupported-browser/+page.svelte` | dropped | group H — see review-group-H.md |
| `src/routes/system/update-available/+page.svelte` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `src/routes/webinars/+page.server.ts` | dropped | group F — see review-group-F.md |
| `src/routes/webinars/+page.svelte` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `src/routes/welcome/about/+page.server.ts` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/about/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/welcome/access/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/welcome/age/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/welcome/back/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/card/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/welcome/codes/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/customise/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/first-crew/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/install/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/welcome/install/iphone/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/welcome/invite/+page.server.ts` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/invite/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/invite/schema.ts` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/join/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/no-signal/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/welcome/notifications/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/phone-safety/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/pin-offer/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/ready/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/someone-else/+page.server.ts` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/someone-else/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/welcome/start/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/story/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/welcome/striving/+page.svelte` | dropped | group A — see review-group-A.md |
| `src/routes/welcome/tour/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/welcome/under-18/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/welcome/walkout/+page.svelte` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `src/routes/wins/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/wins/new/+page.svelte` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `src/routes/worried/+page.svelte` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `tests/e2e/admin-batch-18-part1.spec.ts` | dropped | group G — see review-group-G.md |
| `tests/e2e/admin-batch-18-part2.spec.ts` | dropped | group G — see review-group-G.md |
| `tests/e2e/better-man-batch-12-part1.spec.ts` | dropped | group E — see review-group-E.md |
| `tests/e2e/better-man-batch-13-part1.spec.ts` | dropped | group E — see review-group-E.md |
| `tests/e2e/better-man-batch-13-part2.spec.ts` | dropped | group E — see review-group-E.md |
| `tests/e2e/better-man-batch-14-part1.spec.ts` | dropped | group E — see review-group-E.md |
| `tests/e2e/better-man-batch-14-part2.spec.ts` | dropped | group E — see review-group-E.md |
| `tests/e2e/better-man.spec.ts` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `tests/e2e/cross-role-batch-27.spec.ts` | dropped | group H — see review-group-H.md |
| `tests/e2e/grootman-batch-15-part1.spec.ts` | dropped | group F — see review-group-F.md |
| `tests/e2e/grootman-batch-15-part2.spec.ts` | dropped | group F — see review-group-F.md |
| `tests/e2e/host-resilience-batch-22-part1.spec.ts` | dropped | group H — see review-group-H.md |
| `tests/e2e/host-resilience-batch-22-part2.spec.ts` | dropped | group H — see review-group-H.md |
| `tests/e2e/majita-batch-05-part1.spec.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/e2e/majita-batch-05-part2.spec.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/e2e/majita-batch-06-part1.spec.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/e2e/majita-batch-06-part2.spec.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/e2e/majita-batch-07-part1.spec.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/e2e/majita-batch-07-part2.spec.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/e2e/messages-batch-08-part1.spec.ts` | dropped | group C — see review-group-C.md |
| `tests/e2e/messages-batch-08-part2.spec.ts` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `tests/e2e/messages-batch-08-part3.spec.ts` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `tests/e2e/mod-batch-17-part1.spec.ts` | dropped | group G — see review-group-G.md |
| `tests/e2e/mod-batch-17-part2.spec.ts` | dropped | group G — see review-group-G.md |
| `tests/e2e/onboarding-batch-03-part1.spec.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/e2e/onboarding-batch-03-part2.spec.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/e2e/onboarding-batch-03-part3.spec.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/e2e/onboarding-batch-04-part1.spec.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/e2e/onboarding-batch-04-part2.spec.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/e2e/onboarding-batch-04-part3.spec.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/e2e/pro-batch-16-part1.spec.ts` | dropped | group F — see review-group-F.md |
| `tests/e2e/pro-batch-16-part2.spec.ts` | dropped | group F — see review-group-F.md |
| `tests/e2e/profile-batch-09-part1.spec.ts` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `tests/e2e/profile-batch-09-part2.spec.ts` | dropped | group C — see review-group-C.md |
| `tests/e2e/public-batch-21-part1.spec.ts` | dropped | group H — see review-group-H.md |
| `tests/e2e/public-batch-21-part2.spec.ts` | dropped | group H — see review-group-H.md |
| `tests/e2e/research-batch-19-part1.spec.ts` | dropped | group G — see review-group-G.md |
| `tests/e2e/research-batch-19-part2.spec.ts` | dropped | group G — see review-group-G.md |
| `tests/e2e/settings-batch-10-part1.spec.ts` | dropped | group D — see review-group-D.md |
| `tests/e2e/settings-batch-10-part2.spec.ts` | dropped | group D — see review-group-D.md |
| `tests/e2e/settings-batch-11-part1.spec.ts` | in branch (reviewed, fixed) | group D — see review-group-D.md |
| `tests/e2e/settings-batch-11-part2.spec.ts` | dropped | group D — see review-group-D.md |
| `tests/e2e/system-batch-20-part1.spec.ts` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `tests/e2e/system-batch-20-part2.spec.ts` | dropped | group H — see review-group-H.md |
| `tests/unit/batch-00-panels.test.ts` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `tests/unit/batch-02-part1.test.ts` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `tests/unit/batch-02-part2.test.ts` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `tests/unit/batch-02-part3.test.ts` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `tests/unit/batch-03-part1.test.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/unit/batch-03-part2.test.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/unit/batch-03-part3.test.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/unit/batch-04-part1.test.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/unit/batch-04-part2.test.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/unit/batch-04-part3.test.ts` | in branch (reviewed, fixed) | group A — see review-group-A.md |
| `tests/unit/batch-05-part1.test.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/unit/batch-05-part2.test.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/unit/batch-06-part1.test.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/unit/batch-06-part2.test.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/unit/batch-07-part1.test.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/unit/batch-07-part2.test.ts` | in branch (reviewed, fixed) | group B — see review-group-B.md |
| `tests/unit/batch-08-part1.test.ts` | dropped | group C — see review-group-C.md |
| `tests/unit/batch-08-part2.test.ts` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `tests/unit/batch-08-part3.test.ts` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `tests/unit/batch-09-part1.test.ts` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `tests/unit/batch-09-part2.test.ts` | dropped | group C — see review-group-C.md |
| `tests/unit/batch-10-part1.test.ts` | dropped | group D — see review-group-D.md |
| `tests/unit/batch-10-part2.test.ts` | dropped | group D — see review-group-D.md |
| `tests/unit/batch-11-part1.test.ts` | in branch (reviewed, fixed) | group D — see review-group-D.md |
| `tests/unit/batch-11-part2.test.ts` | dropped | group D — see review-group-D.md |
| `tests/unit/batch-12-part1.test.ts` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `tests/unit/batch-13-part1.test.ts` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `tests/unit/batch-13-part2.test.ts` | dropped | group E — see review-group-E.md |
| `tests/unit/batch-14-part1.test.ts` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `tests/unit/batch-14-part2.test.ts` | dropped | group E — see review-group-E.md |
| `tests/unit/batch-15-part1.test.ts` | dropped | group F — see review-group-F.md |
| `tests/unit/batch-15-part2.test.ts` | dropped | group F — see review-group-F.md |
| `tests/unit/batch-16-part1.test.ts` | dropped | group F — see review-group-F.md |
| `tests/unit/batch-16-part2.test.ts` | dropped | group F — see review-group-F.md |
| `tests/unit/batch-17-part1.test.ts` | dropped | group G — see review-group-G.md |
| `tests/unit/batch-17-part2.test.ts` | dropped | group G — see review-group-G.md |
| `tests/unit/batch-18-part1.test.ts` | dropped | group G — see review-group-G.md |
| `tests/unit/batch-18-part2.test.ts` | dropped | group G — see review-group-G.md |
| `tests/unit/batch-19-part1.test.ts` | dropped | group G — see review-group-G.md |
| `tests/unit/batch-19-part2.test.ts` | dropped | group G — see review-group-G.md |
| `tests/unit/batch-20-part1.test.ts` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `tests/unit/batch-20-part2.test.ts` | dropped | group H — see review-group-H.md |
| `tests/unit/batch-21-part1.test.ts` | dropped | group H — see review-group-H.md |
| `tests/unit/batch-21-part2.test.ts` | dropped | group H — see review-group-H.md |
| `tests/unit/batch-22-part1.test.ts` | dropped | group H — see review-group-H.md |
| `tests/unit/batch-22-part2.test.ts` | dropped | group H — see review-group-H.md |
| `tests/unit/batch-23-part1.test.ts` | dropped | see README |
| `tests/unit/batch-23-part2.test.ts` | dropped | see README |
| `tests/unit/batch-24-part1.test.ts` | dropped | see README |
| `tests/unit/batch-24-part2.test.ts` | dropped | see README |
| `tests/unit/batch-25-part1.test.ts` | dropped | see README |
| `tests/unit/batch-25-part2.test.ts` | dropped | see README |
| `tests/unit/batch-26-part1.test.ts` | dropped | see README |
| `tests/unit/batch-26-part2.test.ts` | dropped | see README |
| `tests/unit/batch-27-part1.test.ts` | dropped | see README |
| `tests/unit/batch-27-part2.test.ts` | dropped | see README |
| `tests/unit/batch-28-part1.test.ts` | dropped | see README |
| `tests/unit/batch-28-part2.test.ts` | dropped | see README |
| `tests/unit/better-man.test.ts` | in branch (reviewed, fixed) | group E — see review-group-E.md |
| `tests/unit/block-filter.test.ts` | in branch (reviewed, fixed) | group C — see review-group-C.md |
| `tests/unit/brotherhood-map.test.ts` | in branch (reviewed, fixed) | group H — see review-group-H.md |
| `tests/unit/composer-feeling.test.ts` | dropped | group B — see review-group-B.md |
| `tests/unit/directory-filter.test.ts` | in branch (reviewed, fixed) | group F — see review-group-F.md |
| `tests/unit/feed-mode.test.ts` | dropped | group B — see review-group-B.md |
| `tests/unit/net.test.ts` | dropped | group C — see review-group-C.md |
| `tests/unit/security-md.test.ts` | dropped | see README |
| `tests/unit/session-thread.test.ts` | dropped | group C — see review-group-C.md |
| `tests/unit/switches-and-composer.test.ts` | dropped | group H — see review-group-H.md |
| `config/escalation.v0.json` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `config/help-safety.v0.json` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `config/safety-plan.v0.json` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `db/migrations/001_six_store_boundaries.sql` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `db/migrations/002_clinical_store.sql` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `db/migrations/003_moderation_community_ops.sql` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `db/migrations/004_admin_research_custodian.sql` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/components/DmHeavyNudge.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/components/EscalationPanel.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/components/GrootmanWorryCard.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/components/HeavyWordsCard.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/components/PlainNumbersBlock.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/components/QuickExitButton.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/escalation.js` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/grootman-safety.js` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/help-care.js` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/help-lines.js` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/safety-plan-store.js` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/safety-plan.js` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/admin-governance-store.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/audit-chain.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/clinical-store.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/hooks-pipeline.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/member-core-store.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/member-session.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/mod-ops-store.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/pg-pools.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/rate-limit.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/request-context.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/research-custodian-store.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/six-store-audit-runner.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/six-store-guard.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/lib/server/step-up-guard.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/admin/helplines/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/admin/audit/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/admin/helplines/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/admin/kill-switches/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/admin/roles/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/admin/sponsors/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/checkin/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/clinical/access-requests/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/clinical/ask-expert/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/clinical/care-queue/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/clinical/care-queue/[id]/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/clinical/sessions/[id]/messages/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/clinical/sessions/[id]/notes/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/custodian/unlink/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/map/provinces/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/me/access-log/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/me/receipts/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/mod/appeals/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/mod/audit/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/mod/crews/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/mod/dm-history/[id]/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/mod/firesides/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/mod/reports/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/mod/reports/[id]/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/research/releases/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/research/studies/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/safety/blocks/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/sponsor/summary/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/api/system/health/+server.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/better-man/journal/help-card/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/checkin/done/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/checkin/first/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/checkin/heavy/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/checkin/talk/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/events/checkin/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/callback/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/care/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/care/close/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/check-in-notice/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/heavy-checkin/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/home-safety/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/location/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/location/result/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/no-counsellor/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/numbers/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/post-waiting/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/request/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/saved-offline/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/someone-else/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/status/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/help/text/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/majita/week/checkins/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/messages/heavy-nudge/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/posts/heavy-words/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/safety-plan/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/safety-plan/[step]/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/safety-plan/[step]/+page.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/system/quick-exit/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `src/routes/welcome/first-checkin/+page.svelte` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `tests/e2e/help-batch-01-part1.spec.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `tests/e2e/help-batch-01-part2.spec.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `tests/e2e/help-batch-01-part3.spec.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `tests/e2e/help-batch-02-part1.spec.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `tests/e2e/help-batch-02-part2.spec.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `tests/e2e/help-batch-02-part3.spec.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `tests/unit/escalation.test.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `tests/unit/grootman-safety.test.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `tests/unit/help-care.test.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `tests/unit/help-lines.test.ts` | not taken — Crisis topic | handed to the Crisis team; never reviewed here |
| `config/screens-612.v0.json` | dropped | not the measure: the tracker is docs/plan/screens-612-tracker.json |
