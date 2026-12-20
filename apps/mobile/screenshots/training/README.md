# Training review

[Light gallery](light/README.md) · [Dark gallery](dark/README.md) · [Photo sources and licenses](../../assets/training/README.md) · [Sample program](footwork.posx.json)

Compare the original app (`0abe104`), main after #158 (`2d45ba1`) and the proposed changes. Select a screenshot to open its full size. Screens with little visual change are included to check consistency.

These are React Native Web renders of the app screens at 412 px wide with the same synthetic data across all three versions. Height expands from 892 px to show scrollable content, including scrolling sheet bodies. On a phone you will scroll. Device services, navigation, account state and storage are simulated. The Health readings are examples. These captures cannot verify Android permissions, native photo selection, watch sync or timing.

## Home

| Original | Before · merged #158 | After · proposed |
|---|---|---|
| [![Training Home original](light/before/home.png)](light/before/home.png) | [![Training Home on main](light/merged/home.png)](light/merged/home.png) | [![Training Home after](light/after/home.png)](light/after/home.png) |

## All comparisons

| Screen | Light | Dark | What to check |
|---|---|---|---|
| First visit | [View](light/README.md#first-visit) | [View](dark/README.md#first-visit) | Try a session, choose exercises, build a program or import before setting up a week. |
| Home | [View](light/README.md#home) | [View](dark/README.md#home) | Compare the scheduled workout, launch options, steps and last sleep reading. |
| Quick start | [View](light/README.md#quick-start) | [View](dark/README.md#quick-start) | Nine session choices. The left side shows the first visit because the original app had no quick start. The middle shows the previous inline shortcuts. |
| Devices | [View](light/README.md#devices) | [View](dark/README.md#devices) | Health Connect controls opened from Home. The left side shows Home before this shortcut. |
| Add an activity | [View](light/README.md#add-an-activity) | [View](dark/README.md#add-an-activity) | Review custom sports, goals and measurements. |
| Log a session | [View](light/README.md#log-a-session) | [View](dark/README.md#log-a-session) | Compare activity, time and effort inputs. |
| Weekly calendar | [View](light/README.md#weekly-calendar) | [View](dark/README.md#weekly-calendar) | Check the order of training and rest days. |
| Edit week | [View](light/README.md#edit-week) | [View](dark/README.md#edit-week) | Check which sessions can replace a day. |
| Session plan | [View](light/README.md#session-plan) | [View](dark/README.md#session-plan) | Check the exercise list and start action. |
| Swap session | [View](light/README.md#swap-session) | [View](dark/README.md#swap-session) | Compare available replacements for today. |
| Fresh library | [View](light/README.md#fresh-library) | [View](dark/README.md#fresh-library) | With no personal entries the revised library offers 25 offline exercises. |
| Exercise library | [View](light/README.md#exercise-library) | [View](dark/README.md#exercise-library) | Compare the same four saved exercises with starters, photo thumbnails and Add actions. |
| Exercise guide | [View](light/README.md#exercise-guide) | [View](dark/README.md#exercise-guide) | Open Goblet squats to see the demonstration, attribution and editing action. |
| Exercise editor | [View](light/README.md#exercise-editor) | [View](dark/README.md#exercise-editor) | Choose a photo at the top, then set the movement, units and optional online media. |
| Create from search | [View](light/README.md#create-from-search) | [View](dark/README.md#create-from-search) | Search for Pivot and jab and choose the tracking unit without leaving the list. |
| Selection order | [View](light/README.md#selection-order) | [View](dark/README.md#selection-order) | Reverse lunges first and Goblet squats second. The original has no multi-select action, so the left side shows the library. |
| Save routine | [View](light/README.md#save-routine) | [View](dark/README.md#save-routine) | Name the selection without replacing the active plan. The library on the left has no equivalent sheet. |
| Programs | [View](light/README.md#programs) | [View](dark/README.md#programs) | Compare entry points for saved and new programs. |
| Program details | [View](light/README.md#program-details) | [View](dark/README.md#program-details) | Review the training week and start action. |
| Start program | [View](light/README.md#start-program) | [View](dark/README.md#start-program) | Review the schedule before activation. |
| Program builder | [View](light/README.md#program-builder) | [View](dark/README.md#program-builder) | Compare the manual program form. |
| AI options | [View](light/README.md#ai-options) | [View](dark/README.md#ai-options) | Review the goal and level controls. No AI service was called. |
| Program exercise picker | [View](light/README.md#program-exercise-picker) | [View](dark/README.md#program-exercise-picker) | Compare available exercises when adding a block to a program. |
| Live workout | [View](light/README.md#live-workout) | [View](dark/README.md#live-workout) | Check weight increments, set targets, rest and session controls. |
| Finish workout | [View](light/README.md#finish-workout) | [View](dark/README.md#finish-workout) | Review effort and save controls. |
| Boxing timer | [View](light/README.md#boxing-timer) | [View](dark/README.md#boxing-timer) | Review the round, next rest and punch callout. |
| Session history | [View](light/README.md#session-history) | [View](dark/README.md#session-history) | Review the recorded session and sets. |
| Skills | [View](light/README.md#skills) | [View](dark/README.md#skills) | Check the skill list and progress. |
| Skill progression | [View](light/README.md#skill-progression) | [View](dark/README.md#skill-progression) | Open Handstand and check step controls. |
| Add skill | [View](light/README.md#add-skill) | [View](dark/README.md#add-skill) | Review the skill entry sheet. |
| Insights | [View](light/README.md#insights) | [View](dark/README.md#insights) | Check progress, volume and personal records. |

## Android retest

1. On a fresh install open Quick start and choose Dumbbell strength. Log a set, extend rest, use Undo, lock the phone and resume. After saving, check the weight in history.
2. In Pick exercises, select two exercises in reverse list order. Search for a new drill, choose Seconds, set a category and add it. Save the routine, reopen it in Programs and check the order and units.
3. Open Goblet squats and choose Add or edit photo, cues or video. Pick a local photo, save, restart offline and check the guide and live session. Cancel a replacement, then remove the local photo and confirm the original returns. Repeat with an exercise without a bundled photo. Deny picker access and check the error.
4. Import [Footwork and core](footwork.posx.json), preview both movements and read their cues offline. Check that shared templates omit personal media. Device-only exercise photos are outside account sync and template exports. Keep your originals.
5. Log a run on a boxing day and confirm boxing stays open in Training and Daily Life. Swap tomorrow for a swim and restart. Check the boxing rounds timer separately.
6. Sync the watch to Samsung Health. Allow Samsung Health to write steps and sleep to Health Connect and Personal OS to read them. Use Training → Devices → Sync now and compare with Health. Repeat to check for duplicates. Revoke sleep access, check the message and restore access.
7. Check both themes with larger text and TalkBack. Look for unreachable controls with the keyboard open and during a workout.
