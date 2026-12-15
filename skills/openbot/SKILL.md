---
name: "openbot"
description: "Engineering playbook distilled from OpenBot (typescript, production). Use when designing or reviewing error_resilience, memory_performance, architecture where The Recorder runs as a Chrome MV3 extension whose service worker can restart at any time,…."
---

# OpenBot Engineering Playbook

- **Source**: [`CopilotKit/OpenBot`](https://github.com/CopilotKit/OpenBot) @ `79f95e5a` (by [@CopilotKit](https://github.com/CopilotKit))
- **Maturity**: `production`
- **Operating Context**: The Recorder runs as a Chrome MV3 extension whose service worker can restart at any time, so live state must be resumable from storage.; Recordings exist only in the user's browser until sent; halting capture must never delete locally kept events.; The same extension connects to vendor cloud, desktop-local, and self-hosted servers, and vendor kill-switches must not bind self-hosted deployments.; Artifact pages are untrusted callers: every method name and argument they supply is attacker-controlled.; Capabilities register and unregister dynamically as artifact pages load and go away.

## Pattern Decision Table
Load a pattern file from `references/patterns/` ONLY when the trigger condition matches your current task AND no anti-trigger applies. Instead Use lists unverified candidates: only consider one when its own trigger matches and none of its exclusions apply. Otherwise use standard practice.

| Pattern | Category | Load When (Trigger) | Skip When (Anti-Trigger) | Instead Use | Reference |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Signed version floor halts work, keeps data | `error_resilience` | A client performs sensitive capture or sends that must stop fleet-wide on a security release. | The server can simply reject old clients with no in-flight local work to protect. | — | [`01-signed-version-floor-halt-not-delete.md`](references/patterns/01-signed-version-floor-halt-not-delete.md) |
| Gate downloads on total disk room | `memory_performance` | Downloads are a down payment on a larger runtime footprint on the same disk. | The runtime footprint is negligible next to the downloads themselves. | — | [`02-disk-room-gate-before-download.md`](references/patterns/02-disk-room-gate-before-download.md) |
| Prefetch bytes before asking consent | `architecture` | Setup has long downloads that need no credentials or consent to fetch. | Downloads themselves are metered, huge, and unlikely to be used (low conversion). | — | [`03-prefetch-before-consent.md`](references/patterns/03-prefetch-before-consent.md) |
| Verify the copy before deleting the source | `error_resilience` | A migration ends in deleting or decommissioning the source copy. | The source is kept indefinitely, so no destructive step needs gating. | — | [`04-verify-before-delete-migration.md`](references/patterns/04-verify-before-delete-migration.md) |

## Quick Transferable Rules
- **Signed version floor halts work, keeps data**: Gate sensitive client work on a signed minimum-version floor scoped to vendor-operated origins; on hold, stop through the normal policy path, keep local data for post-update drain, and let the last verified floor stand while offline.
- **Gate downloads on total disk room**: Require free space for downloads plus the runtime footprint before starting; if short, start nothing, show the numbers, re-check periodically, and treat a room-hold as resumable, not failure.
- **Prefetch bytes before asking consent**: In a consent-gated setup, start all credential-free downloads into a verified cache when the first screen shows, and keep every privileged action behind the explicit go-ahead.
- **Verify the copy before deleting the source**: Gate source deletion on destination verification (match verdict plus per-kind counts: found + deliberately-excluded >= exported), commit the move record before removing, and make re-runs add only what is missing.
