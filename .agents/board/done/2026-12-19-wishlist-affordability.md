---
id: pos-93
title: Compare savings goals against commitments and make contribution writes atomic
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/wishlist-affordability
worktree: none
scope: ["apps/mobile/src/modules/wishlist/**", "apps/mobile/src/modules/finance/hooks/use-dream-funding.ts", "apps/mobile/src/modules/finance/data/finance-actions.ts", "apps/mobile/src/modules/finance/components/finance-sheets.tsx", "packages/ai/src/assistant/tools/finance.tools.ts", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/wishlist/**", "apps/mobile/src/modules/finance/hooks/use-dream-funding.ts", "apps/mobile/src/modules/finance/data/finance-actions.ts", "apps/mobile/src/modules/finance/components/finance-sheets.tsx", "packages/ai/src/assistant/tools/finance.tools.ts", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Compare savings goals against commitments and make contribution writes atomic. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Show available funds after existing commitments and save a contribution with its ledger entry. Forced SQLite rollback and retry passed. AI tests, workspace types, architecture and lint passed.

Validation with Bun on mobile and domain sources

```text
 458 pass
 0 fail
 1648 expect() calls
Ran 458 tests across 75 files. [595.00ms]
```
