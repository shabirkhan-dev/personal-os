---
id: pos-83
title: Require fresh authentication when opening Finance and Health
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/private-modules
worktree: none
scope: ["apps/mobile/src/components/app-lock-gate.tsx", "apps/mobile/src/lib/security/**", "apps/mobile/src/modules/profile/components/security-screen.tsx"]
allowed_shared: ["apps/mobile/src/components/app-lock-gate.tsx", "apps/mobile/src/lib/security/**", "apps/mobile/src/modules/profile/components/security-screen.tsx"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Require fresh authentication when opening Finance and Health. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Use the existing device prompt and secure settings for module entry via Home and deep links. This does not redact cross-module summaries, search or exports.

Validation with Bun on mobile and domain sources

```text
 396 pass
 0 fail
 1407 expect() calls
Ran 396 tests across 63 files. [604.00ms]
```
