---
id: pos-69
title: Prevent duplicate payments for the same recurring bill month
type: bug
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/bill-payments
worktree: none
scope: ["apps/mobile/src/modules/finance/**", "packages/domain/src/finance/**"]
allowed_shared: ["apps/mobile/src/modules/finance/**", "packages/domain/src/finance/**"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Prevent duplicate payments for the same recurring bill month. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Skip paid occurrences and save each payment and bill together. Generated bill IDs produce stable payment keys across clients.

Validation with Bun on mobile and domain sources

```text
 396 pass
 0 fail
 1405 expect() calls
Ran 396 tests across 62 files. [587.00ms]
```
