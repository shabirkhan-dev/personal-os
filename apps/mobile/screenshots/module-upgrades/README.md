# Personal OS · What changed?

Compare the public v0.8.1-beta.1 code (ed32a56) with the combined module work (eed1419). The first Daily Life update has since landed on main. The pictures show screen components rendered with React Native Web and sample records. The previews use the app’s UI and calculation code with simulated data hooks, navigation and native services. They omit the app shell and use static animations. Phone testing is still pending.

## 1. Recover a late start

Open **Daily Life → Plan the day → Catch up → Preview changes**. The old plan still shows a proposal at 09:00 and a call at 10:00. At 10:30 the new preview moves the proposal to 10:30 and the call to 11:20. Lunch stays at 13:00. Try **Keep original**, then preview again and choose **Apply to draft**. Check the changes before saving.

![Daily Life before and after with two overdue tasks moved forward](daily.png)

Try **Low energy** or **Travel** with a fixed appointment. Check that the appointment stays put and anything that cannot fit remains visible. Start a personal task, pause it, resume it and close the day with one unfinished task selected. Look for one copy tomorrow.

## 2. Check which days were actually logged

Open **Weekly review**. Two water entries of 1.8 L and 2.2 L used to yield 0.6 L a day because the app divided by seven. The new screen shows 2.0 L across the two recorded days. It also shows last week’s figures. Pick a change and tap **Add to Calendar for tomorrow**. Reopen the review to see the saved choice.

![Weekly Review shows recorded days and one change to schedule](review.png)

## 3. Find one past transaction

Open **Search**. Try a word first, then add a date such as **coffee 2026-05-14**. Use a date you have a record for. Tap the matching purchase to open the entry. The 7, 30 and 90 day filters also work without a keyword.

![Search narrows three purchases to one matching transaction](search.png)

## 4. Schedule a recurring appointment

Open **Calendar → New event**. Set the appointment to 10:00, choose **Weekly**, add 15 minutes of travel and set a time zone. Save, then open one occurrence to skip just that day. Other edits apply to the series.

![Calendar editor before and after with weekly repetition, one skipped date option, travel and time zone](calendar.png)

## What to try in the other 15 modules

| Module | Before | What to check now |
|---|---|---|
| Home | The overview offered less guidance on what to do first. | Finish one of up to three explained priorities. Check which task moves up. |
| Reminders | Rescheduling could leave old alerts or lose pending ones. | Snooze a dose, complete it and reopen the app. The stale alert should clear. |
| Finance | One balance hid where the money was held. | Move 500 from bank to wallet. Total funds and spending should stay unchanged. Check a partial refund and the 30-day forecast. |
| Wishlist | A budget alone could make an item look affordable before bills. | Compare the savings gap after unpaid bills and protected savings. |
| Food | Meal changes had fewer constraints. | Pick meal slots, ingredients on hand, exclusions and a cost cap. Preview swaps while preserving logged meals. Text exclusions do not establish allergy safety. |
| Workout | An interruption could cost you your place. | Leave mid-set, resume the weight and timer, then try a lighter session or equipment alternative. |
| Health | Medication, symptoms and sleep were harder to review together. | Open Records → Timeline. Filter by date and check the source of each entry. |
| Care | Routines could still suggest a product you stopped using. | Mark it unavailable or record a reaction. Restock it and check that a reaction still holds the step. |
| Faith | Changing location could interfere with home prayer times. | In Prayer reminders, enable travel, then restore the home schedule. Check your manual times. |
| Career | Skill practice and applications were separate. | Match an unfinished skill to a role, open its practice question, then check the follow-up draft after an interview. |
| Fashion | Suggestions could include items in the wash. | Mark an item unavailable, favorite another and switch between Work and Training. |
| Assistant | An early decline could stay unresolved and Undo could overwrite newer edits. | Review a batch, decline one action and approve another. Edit the resulting record before trying Undo. New guarded actions should preserve the later edit. |
| Templates | Reimport could duplicate items or clear other budget limits. | Import the same set twice. Check for existing items and verify unselected limits stay unchanged. |
| Profile and Settings | Automatic backups shared a folder setting across accounts. | Choose a backup folder again for each account. Check restore counts and the option to keep local setup before confirming. Use disposable test data. |
| Onboarding | Revisiting goals could reset manual module choices. | Pick modules, resume setup and change goals. Later use Profile → Revise goals to change priorities without replaying setup. |

**Upgrade notes** · The public beta lacks these updates. Older clients may classify transfers and refunds as spending. Update all clients and the assistant together before using those entries across devices. Backups contain readable personal data. Use a private folder.
