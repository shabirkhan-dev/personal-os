---
id: pos-97
title: Pause linked routine steps when products run out or a reaction is reported
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/care-pauses
worktree: none
scope: ["apps/mobile/src/modules/care/**", "packages/domain/src/care/**", "packages/ai/src/assistant/tools/care.tools.ts", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/care/**", "packages/domain/src/care/**", "packages/ai/src/assistant/tools/care.tools.ts", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Pause linked routine steps when products run out or a reaction is reported. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Workspace types, lint and architecture checked. See module progress for device checks and limits.

Validation with Bun on mobile and domain sources

```text
 468 pass
 0 fail
 1679 expect() calls
Ran 468 tests across 78 files. [684.00ms]
```
