---
id: pos-89
title: Rank three actionable Home priorities from live progress with reasons and privacy filtering
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/home-live-priorities
worktree: none
scope: ["apps/mobile/src/modules/home/**", "apps/mobile/src/app/(home)/index.tsx", "apps/mobile/src/modules/calendar/components/calendar-week-card.tsx", "apps/mobile/src/modules/daily/components/daily-overview.tsx", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/home/**", "apps/mobile/src/app/(home)/index.tsx", "apps/mobile/src/modules/calendar/components/calendar-week-card.tsx", "apps/mobile/src/modules/daily/components/daily-overview.tsx", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Rank three actionable Home priorities from live progress with reasons and privacy filtering. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Use current progress, deadlines and privacy settings across priority rows and Overview. Type checks, lint, architecture and Bun suites passed. Device checks pending.

Validation with Bun on mobile and domain sources

```text
 443 pass
 0 fail
 1594 expect() calls
Ran 443 tests across 71 files. [578.00ms]
```
