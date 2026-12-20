---
id: pos-92
title: Reconcile cash bank and wallet balances with transfers refunds and upcoming commitments
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/finance-ledger
worktree: none
scope: ["apps/mobile/src/modules/finance/**", "packages/domain/src/finance/**", "packages/ai/src/assistant/tools/finance.tools.ts", "packages/ai/src/finance.schema.ts", "apps/mobile/src/modules/review/lib/review-math.ts", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/finance/**", "packages/domain/src/finance/**", "packages/ai/src/assistant/tools/finance.tools.ts", "packages/ai/src/finance.schema.ts", "apps/mobile/src/modules/review/lib/review-math.ts", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Reconcile cash bank and wallet balances with transfers refunds and upcoming commitments. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Cash, bank and wallet splits, neutral transfers, bounded refunds and unpaid bill forecast. Verified 25 AI tests, type checks, lint, architecture and mobile/domain suites. Review compatibility and device sync before release.

Validation with Bun on mobile and domain sources

```text
 455 pass
 0 fail
 1637 expect() calls
Ran 455 tests across 74 files. [632.00ms]
```
