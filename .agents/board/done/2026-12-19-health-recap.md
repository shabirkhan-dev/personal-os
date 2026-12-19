---
id: pos-78
title: Show missed doses and identify failed health imports
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/health-recap
worktree: none
scope: ["apps/mobile/src/modules/health/**"]
allowed_shared: ["apps/mobile/src/modules/health/**"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Show missed doses and identify failed health imports. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Distinguish unmarked from skipped doses over seven completed days. Show failed import types and saved counts.

Validation with Bun on mobile and domain sources

```text
 396 pass
 0 fail
 1404 expect() calls
Ran 396 tests across 62 files. [552.00ms]
```
