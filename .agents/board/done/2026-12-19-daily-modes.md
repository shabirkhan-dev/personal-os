---
id: pos-87
title: Preview day modes around energy, location, rest and user-selected time windows
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/daily-modes
worktree: none
scope: ["apps/mobile/src/modules/daily/**", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/daily/**", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Preview day modes around energy, location, rest and user-selected time windows. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Support ten preview modes with explicit windows and user-entered preferences. Local type, lint and architecture checks passed. Device checks are open.

Validation with Bun on mobile and domain sources

```text
 435 pass
 0 fail
 1574 expect() calls
Ran 435 tests across 69 files. [575.00ms]
```
