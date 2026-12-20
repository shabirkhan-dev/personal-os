---
id: pos-110
title: Training media and full screen comparison
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/training-media
worktree: none
scope: [apps/mobile/src/modules/workout/**, apps/mobile/src/modules/templates/**, apps/mobile/src/modules/health/**, apps/mobile/assets/training/**, apps/mobile/screenshots/training/**]
allowed_shared: [apps/mobile/src/modules/workout/**, apps/mobile/src/modules/templates/**, apps/mobile/src/modules/health/**, apps/mobile/assets/training/**, apps/mobile/screenshots/training/**]
created: 2026-12-20
updated: 2026-12-20
---

## Acceptance

Use real exercise photos with attribution or user media, follow Kit v2, and compare all Training screens against main.

## Resolution

PR #158 merged while the review was underway. This follow-up uses the merged main commit 2d45ba1 as its base. It replaces sport drawings and the inline carousel with shared Kit controls, three attributed wger exercise photos, optional local photo selection and text-only exercise guides where media is absent. The Training prompt and sample omit drawing data. Local photo references are separate from exercise records and shared templates.

The gallery in apps/mobile/screenshots/training covers Training Home and all 12 Training routes, including 31 screen and interaction states per theme. It shows the original app, merged #158 and this revision. The views use synthetic data, web rendering, expanded scroll areas and simulated native services.

## Verification

- Mobile and domain tests passed with 488 tests across 82 files and 1,765 assertions. The sample program parsed with both exercises.
- Workspace typecheck passed all seven tasks. Lint, architecture and naming checks passed with 41 mobile lint warnings.
- Simulated storage checks covered local photo hydration, invalid paths, account isolation, replacement, removal and failed writes.
- Expo Android export included all three photos. Native photo permissions, Samsung Health, Health Connect, TalkBack and workout resume still need an Android device.
- The screen review used Kit v2 source components. A direct Figma comparison was unavailable.
