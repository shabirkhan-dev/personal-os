---
id: pos-77
title: Surface three timely actions for enabled modules on Home
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/home-priorities
worktree: none
scope: ["apps/mobile/src/modules/home/**", "apps/mobile/src/app/(home)/index.tsx"]
allowed_shared: ["apps/mobile/src/modules/home/**", "apps/mobile/src/app/(home)/index.tsx"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Surface three timely actions for enabled modules on Home. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Promote outstanding doses, overdue checkups and follow-ups above the routine. Respect the hidden balance setting.

Validation with Bun on mobile and domain sources

```text
 396 pass
 0 fail
 1404 expect() calls
Ran 396 tests across 62 files. [602.00ms]
```
