---
id: pos-81
title: Offer a smaller starting set and progressive module discovery
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/onboarding-choices
worktree: none
scope: ["apps/mobile/src/app/(onboarding)/modules.tsx", "apps/mobile/src/modules/onboarding/lib/**"]
allowed_shared: ["apps/mobile/src/app/(onboarding)/modules.tsx", "apps/mobile/src/modules/onboarding/lib/**"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Offer a smaller starting set and progressive module discovery. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Start with Daily Life or restore goal recommendations. Expand optional modules with their summaries and enabled count.

Validation with Bun on mobile and domain sources

```text
 395 pass
 0 fail
 1402 expect() calls
Ran 395 tests across 62 files. [646.00ms]
```
