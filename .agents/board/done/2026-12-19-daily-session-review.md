---
id: pos-88
title: Preview an extension and let people exclude inaccurate sessions from time estimates
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/daily-session-review
worktree: none
scope: ["apps/mobile/src/modules/daily/**", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/daily/**", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Preview an extension and let people exclude inaccurate sessions from time estimates. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Protect commitments when extending, allow excluding inaccurate session times, and verify persistence with the SQLite driver. Workspace type checks, architecture and lint passed.

Validation with Bun on mobile and domain sources

```text
 439 pass
 0 fail
 1587 expect() calls
Ran 439 tests across 70 files. [594.00ms]
```
