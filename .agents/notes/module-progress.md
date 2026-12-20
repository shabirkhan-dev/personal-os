# Personal OS module progress

Baseline is main at ed32a56, after PRs #116–132. Earlier features are the starting point. Each row describes an outcome to verify before closing that module. Work proceeds in order. Mark delivery separately from local validation and device testing.

| Order | Module | Acceptance scenario | State |
|---|---|---|---|
| 01 | Daily Life | Recover from a late start around real appointments, manage a task, undo and review the result offline | Implemented · PR and device review pending |
| 02 | Home | Show three explainable priorities that change as tasks finish and respect hidden modules | Implemented · review pending |
| 03 | Calendar | Resolve overlap, travel buffers, exceptions and time zone changes for repeating events | Implemented · review pending |
| 04 | Reminders | Reconcile rescheduled, snoozed, completed and missed items across a restart | Implemented · review pending |
| 05 | Finance | Reconcile accounts, transfers, refunds and cash flow with recurring commitments | Implemented · review pending |
| 06 | Wishlist | Compare affordability against committed expenses and savings goals | Implemented · review pending |
| 07 | Food | Adapt a meal plan to pantry stock, restrictions, budget and substitutions | Implemented · review pending |
| 08 | Workout | Resume interrupted sessions and adapt progression to recovery and equipment | Implemented · review pending |
| 09 | Health | Review a longitudinal medication, symptom, sleep and appointment timeline with provenance | Implemented · review pending |
| 10 | Care | Adjust routines for product availability and reported reactions | Implemented · review pending |
| 11 | Faith | Respect individual practice, travel and local time changes | Implemented · review pending |
| 12 | Career | Connect skill gaps and application stages to interview prep and follow-ups | Implemented · review pending |
| 13 | Fashion | Suggest available outfits using weather, occasion and preferences | Implemented · review pending |
| 14 | Review | Explain trends with evidence and turn one chosen change into a plan | Implemented · review pending |
| 15 | Assistant | Preview, approve, recover and undo multi-step actions with permissions | Implemented · review pending |
| 16 | Search | Answer historical queries with date filters and links to source records | Implemented · review pending |
| 17 | Templates | Preview, customize and safely reapply plans without duplicates | Implemented · review pending |
| 18 | Profile and Settings | Review privacy, export, restore and preferences across account changes | Implemented · review pending |
| 19 | Onboarding | Resume progressive setup, revise goals and preserve existing choices | Implemented · review pending |

## Release checklist

The module sections below are a chronological record. Follow this checklist for the current next steps.

- [ ] Review the stacked changes from #133 through #136, then #138 onward in the order below. Start on Daily Life. Confirm the base before each merge and run CI on the resulting main comparison.
- [ ] On a phone, verify offline launch, background and restart, accessibility with larger text, notification permissions, and account sync. Include day rollover and time zone changes. Record device, OS version and result for each module below.
- [ ] Test upgrading from v0.8.1-beta.1 with a backup. Check transfers and refunds across all active clients before enabling shared use. Choose a daily backup folder again for each account.
- [ ] Review restore on disposable test data, grant and revoke permissions, and verify goal changes preserve modules. Resolve device findings before publishing a build.

## Completion checks

- Verify ordinary use, changes of plan, incomplete input, offline persistence, undo and migration from existing data.
- Check cross-module updates, disabled modules, accessibility, loading and failure states.
- Record tests, review link, outstanding limitations and real-device results. Keep the current item active until verified.

## Daily Life

Audit found that Later only hid an ID, manual blocks did not appear in Now, custom blocks opened Sleep, personal event duration was lost, and Regenerate deleted the saved plan before acceptance.

### pos-84 · [Adaptive planning and activity recovery](https://github.com/shabirkhan-dev/personal-os/pull/133)

- Implemented Catch up, Busy, Low energy and targeted Later previews. Fixed commitments, personal event duration, priorities, minimum lengths and deadlines constrain placement. Unplaced work stays visible. Refresh keeps existing work. Undo covers the last draft edit.
- Implemented separate plan timers, pause and resume, partial work, skip reasons, completion and reopen. Timed personal events appear in Now. Closing the day compares measured time with estimates and lets you select personal work for tomorrow. After three measured completions the editor offers the median duration.
- Local evidence includes 423 passing mobile and domain tests, 11 new cases, workspace type checks, lint and architecture checks. Restart coverage here is a serialization test. Device restart, offline sync and screen reader checks remain open.
- Task order and buffers are covered by pos-86. Home follows Daily Life.

### Device verification queue

1. Upgrade with a saved plan, open while offline, start late and preview around a calendar appointment and prayer. Cancel, apply, undo and save. Confirm the appointment and prayer stay unchanged.
2. Start a personal task, kill and reopen the app, pause, resume and finish. Check elapsed time and reopen. Verify an action on a linked block leaves the original module untouched.
3. Close the day with one unfinished task selected. Check tomorrow for exactly one copy. Reconnect, sync and check a second device.
4. Repeat with large text and a screen reader. Check sheet scrolling, focus, labels, button reachability and errors.

### pos-85 · [Previous save and recurring personal routines](https://github.com/shabirkhan-dev/personal-os/pull/134)

- Preview the previous saved version, retaining tracked work and live appointments. Saving stores one previous version alongside the plan. Changes to the draft can still be undone.
- Personal blocks can repeat daily, on weekdays, on weekends or weekly. A one-day change leaves the repeat schedule intact. Stop repeating ends future occurrences when saved. The scheduled copy takes precedence over carryover with the same ID.
- Local verification passed with 427 tests, type checks, architecture checks and lint with existing warnings. Four new cases cover weekday selection, gaps between saved plans, stopping, malformed rules, deduplication and restoration.
- Device checks remain open. Test a weekly task across a time zone change, save a one-day edit, skip it, carry it and restore the previous version after a restart.

### pos-86 · [Task order, preparation and recovery](https://github.com/shabirkhan-dev/personal-os/pull/135)

- Schedule a block after another task today. Previews account for prerequisite order, priority among eligible blocks, reserved preparation or travel time and recovery. Missing or skipped prerequisites and cycles stay visible for manual review. Manual schedules can still be saved with warnings.
- 431 tests passed. Workspace type checks, architecture and lint passed with existing warnings. Local checks cover buffer conflicts, later moves with fixed dependents, circular or missing tasks, and persistence. Verify time entry, ordering and long task lists on a phone.
- Day modes and preferences follow in pos-87. Home remains next in the module queue.

### pos-87 · [Day modes, energy and location](https://github.com/shabirkhan-dev/personal-os/pull/136)

- Preview travel and exam reservations, a custom availability window, a user-entered fasting window for flexible food blocks, weekend wake time, recovery breaks and an essentials-only adjustment for sick days. The existing plan is the normal day. Modes change the proposed schedule for today only.
- Location is a manually entered label. Mismatches and high-demand work on a low-energy day stay visible for review. No GPS or automatic religious time calculation is involved.
- Verified 435 mobile and domain tests, workspace type checks, architecture and lint with existing warnings. GitHub CI and Security passed for #133. Later stacked branches need CI against main when retargeted.
- Feedback and extensions follow in pos-88. Home is second. The public beta workflow builds the earlier main revision and excludes these changes.

### pos-88 · [Session review](https://github.com/shabirkhan-dev/personal-os/pull/138)

- Preview 15 more minutes during a running activity. The extension respects appointments, recovery, deadlines and wind-down. Uncheck inaccurate sessions at day close to exclude them from future estimates without deleting history.
- Verified 439 tests, architecture, workspace types and lint with existing warnings. A SQLite test reopens the record store on the same in-memory database and verifies the running timer, routine, carryover, previous version and pending sync records.
- Daily Life is ready for phone testing and review. On a device, verify process termination and cross-device sync, plus the checks above. Next implementation is Home.

## Home · [pos-89](https://github.com/shabirkhan-dev/personal-os/pull/139)

- Show up to three distinct priorities. Urgent health and career items come first, then running, current, deadline-sensitive, interrupted, missed essential and upcoming work. Each row explains the choice. A scheduled row opens its activity controls.
- Skip disabled modules, completed work, deferred tasks and unresolved prerequisites. Hide protected finance and health rows when private module locking is enabled. Hidden amounts also suppress finance details in the Overview timeline and calendar card.
- Local verification passed with 443 tests, workspace type checks, architecture and lint with existing warnings. Four new tests exercise changing rank, privacy, deadlines and removal after completion. Next on device, check that finishing a task reranks Overview, and verify private mode and large text. Calendar follows.

## Calendar · [pos-90](https://github.com/shabirkhan-dev/personal-os/pull/140)

- Single-day personal events support daily, weekday, weekly and monthly repeats with an optional inclusive end date. Skip and restore individual dates. Other edits affect the whole series. Months without the requested day are skipped.
- Times follow the device unless a zone is chosen. The first occurrence wins during fall-back and missing spring-forward times advance through the gap. Calendar and the assistant share the same rules. The agenda warns about overlaps including travel. Change the start time or skip a date to resolve a conflict. Daily Life reserves the same travel time.
- Verified 448 mobile and domain tests and 25 AI tests. Workspace type checks, architecture and lint passed with warnings. New tests cover DST, date-line changes, month ends, exceptions, invalid dates and travel. Check device zone changes and the event editor on Android. Overnight splits and moving a single instance independently are outside this version. Next is Reminders.

## Reminders · [pos-91](https://github.com/shabirkhan-dev/personal-os/pull/141)

- Compare intended reminders with actual pending requests. Replace changed requests by identifier, restore missing requests and remove obsolete ones while leaving other groups intact. Expired one-offs are not replayed.
- Durable local receipts retain the last 128 acknowledged notification actions. A failed handler can retry. The receipt and the original action use separate writes, so a crash between them can still permit a replay. Snoozes keep the original delivery day. Completed or removed doses clear stale snoozes. Unexpired late-night follow-ups survive midnight.
- Verified 452 tests, workspace types, lint and architecture including SQLite reopening and concurrent responses. Device queue includes notification delivery after reboot, background actions, permission changes, exact alarms and iOS pending-request limits. Next is Finance.

## Finance · [pos-92](https://github.com/shabirkhan-dev/personal-os/pull/142)

- Finance History reconciles a known balance into cash, bank and mobile wallet. Transfers move money between these accounts without changing income, spending or total balance. Ordinary purchases support linked partial refunds up to the remaining amount. Remove refunds before editing the purchase. Bill payments, purification and Wishlist savings retain their own reversal flows.
- Cash forecast reserves unpaid bills for 30 days and arrears from this month and last. It excludes future earnings and unrecorded costs. A new total balance resets the split. Reconciliation sets a new opening balance and date.
- Verified 455 mobile and domain tests, 25 AI tests, workspace type checks, lint and architecture. Test currency input and sync on device. Deploy updated clients and assistant together before sharing new entry kinds with older versions, which may treat unfamiliar kinds as spending. Next is Wishlist.

## Wishlist · [pos-93](https://github.com/shabirkhan-dev/personal-os/pull/143)

- Compare each option against remaining budget and cash after protecting recorded savings and upcoming bills. Show the gap and time at actual income separately from estimates based on planned pay. Private or disabled Finance hides this comparison.
- A contribution and its Finance entry now save or reverse in one local transaction. Recheck the current goal and budget before saving. Unlinking a contribution goes through Wishlist. The forecast is advisory. Budget line room and the remaining goal are enforced.
- Verified 458 mobile and domain tests, 25 AI tests, type checks, lint and architecture. Forced a SQLite write failure, verified rollback and successfully retried. Device sync and concurrent changes from separate devices still need verification. Food follows.

## Food · [pos-94](https://github.com/shabirkhan-dev/personal-os/pull/144)

- Preview one day of substitutions from saved recipes. Select the slots to replace, mark pantry ingredients, enter words to avoid and optionally cap the daily recipe cost. Existing ingredient ticks count. A priced plan reserves room for the cheapest remaining choices. Logged and unselected slots stay unchanged.
- Exclusions are text matches for this preview only. They cannot check allergy safety. Stock reflects presence, not quantity. A cap requires prices. Estimates use planned portions, with one serving for replacements.
- 461 tests passed with workspace types, lint and architecture. Cases cover cost reservation, unavailable ingredients, unknown prices, pantry matches and logged slots. On device verify the preview, save, and regenerated grocery list. Workout follows.

## Workout · [pos-95](https://github.com/shabirkhan-dev/personal-os/pull/145)

- Save the active exercise snapshot, reps, weight and hold timer locally. Pause preserves time. Resume or explicitly discard an existing workout before starting a different one. Closing the final review and reopening it does not log the last set twice.
- Offer same-pattern equipment substitutions or a lighter option with fewer sets and longer rest when readiness is low. Adjustments are for this workout only and remove progression credit for the changed exercise.
- 464 tests passed with lint, architecture and type checks. On device verify interrupted countdowns, rest notifications, final review and Android process death. The existing local document store delays writes by 250 ms. A forced exit inside that interval could lose the last input. Health follows.

## Health · [pos-96](https://github.com/shabirkhan-dev/personal-os/pull/146)

- Records now has a searchable Timeline. Filter medication logs, symptoms, sleep, visits, readings, lab results and documents for 7, 30, 90 days or all history through today.
- Each item retains its source. Separate sleep observations stay separate. Dose rows show scheduled time and actual logging time. The timeline makes no diagnosis or causal inference.
- 466 tests passed with workspace types, lint and architecture. Check imported data, private mode and long histories on device. Next is Care.

## Care · [pos-97](https://github.com/shabirkhan-dev/personal-os/pull/147)

- Mark products unavailable or record a reaction. Held steps remain editable and are left out of active routines and assistant logging. Restocking preserves the reaction until explicitly cleared.
- 468 mobile and domain tests and 25 AI tests passed. Check shelf changes and linked steps on device. Faith follows.

## Faith · [pos-98](https://github.com/shabirkhan-dev/personal-os/pull/148)

- Prayer reminders can switch to a temporary location and calculated times. Restore home prayers, manual times, method and school after the trip. A phone zone change prompts a review without collecting location in the background.
- 470 tests passed. Check location denial, notification replacement and actual time zone changes on device. Legacy schedules learn their zone at the next setup or location save. Career follows.

## Career · [pos-99](https://github.com/shabirkhan-dev/personal-os/pull/149)

- Match unfinished skill days to role and notes by shared terms. Show the match and a practice question in interview prep. Offer an editable follow-up after the interview ends until a nudge is logged.
- 472 tests passed. Verify the skill path and mail handoff on device. A logged nudge records a handoff, not delivery. Fashion follows.

## Fashion · [pos-100](https://github.com/shabirkhan-dev/personal-os/pull/150)

- Exclude unavailable pieces when proposing outfits and refresh affected saved suggestions without rewriting wear history. Prefer favorites, choose Everyday, Work or Training on Fashion Home and penalize unsuitable shoes in rain.
- 473 tests passed. Occasion matching uses garment names and is a preference. Verify wardrobe sync, saved plan review and narrow layouts on device. Review follows.

## Review · [pos-101](https://github.com/shabirkhan-dev/personal-os/pull/151)

- Compare each measure with the preceding seven dates and flag missing history. Use configured prayer counts, logged water days and actual spending records. Add one suggestion per local week as an all-day event tomorrow.
- 475 tests passed. Comparisons use current settings for both periods. Verify calendar edit, deletion and sync on device. Assistant follows.

## Assistant · [pos-102](https://github.com/shabirkhan-dev/personal-os/pull/152)

- If any step requires approval, show every mutation for review first. Preserve early declines and resume remaining approvals from stored decisions. Review actions lists changes newest first. Each can be undone separately.
- For new actions, compare saved results with every affected row before undo. Retry skips rows already restored. A competing write after preflight can still cause a partial restore. Older cards lack comparison data. No automatic replay of ambiguous writes after a crash.
- 475 mobile/domain, 28 AI and 110 API tests passed. Check reconnects and both AI backends on device. Search follows.

## Search · [pos-103](https://github.com/shabirkhan-dev/personal-os/pull/153)

- Search by YYYY-MM-DD, or combine words with a 7, 30 or 90 day window. Show total matches and dates. Open matching transactions, training sessions and calendar events. Distinguish transfers and refunds.
- 476 tests passed. Health links open the relevant list. Dates for applications and clothes reflect creation. Calendar indexes the saved start date. Verify route loading on device. Templates follow.

## Templates · [pos-104](https://github.com/shabirkhan-dev/personal-os/pull/154)

- Check live data when opening and applying a template. Skip matching records, protect challenge progress, filter repeated routine steps and let people select individual budget and minimum items. Preview product and area additions and confirm replacements.
- 478 tests passed. Duplicate detection uses saved IDs and normalized names or card content. Renamed records with new IDs can appear new. Verify partial failures, repeat imports and capacity limits on device. Profile and Settings follow.

## Profile and Settings · [pos-105](https://github.com/shabirkhan-dev/personal-os/pull/155)

- Separate daily backup settings by account and restrict cleanup to that schedule's files. Pause unassigned legacy schedules until the folder is chosen again. Automatic writes check storage ownership. Confirm sharing readable files and preview new, matching and removed records before restore.
- Default to keeping local setup, home, profile and theme. Module settings still restore with their records. Reject duplicate or missing record IDs. 481 tests passed. Test account changes, permissions, folder access and photo restore on device. Restore spans files and database writes and is not atomic. Onboarding follows.

## Onboarding · [pos-106](https://github.com/shabirkhan-dev/personal-os/pulls?q=is%3Apr+head%3Aagent%2Fmobile%2Fonboarding-revisions)

- Save setup steps immediately, flush pending edits when the app backgrounds and serialize draft writes and deletion. Preserve manual module choices through ranked goal edits, spoken corrections and resumed setup. Old drafts infer manual selection when it differs from the recommended list.
- Profile now offers Revise goals separately from Replay onboarding. Review the suggested modules, save a new ranking or dismiss without changing the existing setup.
- Verify backgrounding, force-close, offline resume and sign-in on device. A forced exit before a pending save completes can lose the latest keystrokes.

## Combined validation

All 19 modules have implementation and local checks. The four workspace suites passed with 450 mobile, 33 domain, 28 AI and 110 API tests using local PostgreSQL for the API. Workspace type checks, architecture, lint with warnings and Android Expo export passed. This checks bundling only. The published beta predates these branches. Review and device verification remain open, starting with Daily Life.
