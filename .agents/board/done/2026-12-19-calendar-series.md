---
id: pos-90
title: Handle recurring event exceptions, zoned times, travel buffers and schedule conflicts
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/calendar-series
worktree: none
scope: ["apps/mobile/src/modules/calendar/**", "apps/mobile/src/modules/daily/lib/timeline.ts", "packages/domain/src/calendar/**", "packages/ai/src/assistant/tools/calendar.tools.ts", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/calendar/**", "apps/mobile/src/modules/daily/lib/timeline.ts", "packages/domain/src/calendar/**", "packages/ai/src/assistant/tools/calendar.tools.ts", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Handle recurring event exceptions, zoned times, travel buffers and schedule conflicts. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Shared recurrence rules and exceptions across Calendar and assistant. Added travel-aware Daily reservations and agenda conflicts. Workspace types, lint, architecture and 25 AI tests passed. Device verification open.

Validation with Bun on mobile and domain sources

```text
 448 pass
 0 fail
 1606 expect() calls
Ran 448 tests across 72 files. [667.00ms]
```
