---
id: pos-79
title: Review missed prayer logs by period and verify reminder location
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/faith-history
worktree: none
scope: ["apps/mobile/src/modules/faith/**"]
allowed_shared: ["apps/mobile/src/modules/faith/**"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Review missed prayer logs by period and verify reminder location. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Filter history by the recap period and explicit missed logs. Show the saved location or manual timing and open reminder settings.

Validation with Bun on mobile and domain sources

```text
 396 pass
 0 fail
 1403 expect() calls
Ran 396 tests across 63 files. [455.00ms]
```
