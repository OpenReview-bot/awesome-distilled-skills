---
name: "whatomate"
description: "Engineering playbook distilled from whatomate (go, production). Use when designing or reviewing error_resilience, testing_verification where Redis queues must survive worker crashes without losing or duplicating customer messages.."
---

# whatomate Engineering Playbook

- **Source**: [`shridarpatil/whatomate`](https://github.com/shridarpatil/whatomate) @ `cbbd8977` (by [@shridarpatil](https://github.com/shridarpatil))
- **Maturity**: `production`
- **Operating Context**: Redis queues must survive worker crashes without losing or duplicating customer messages.; Multi-tenant rows with soft deletes; webhooks and workers race on the same records.; Outbound HTTP to tenant-supplied URLs runs inside the trust boundary (SSRF risk).; Campaign jobs execute long after enqueue; enqueue-time state is stale at execution.

## Pattern Decision Table
Load a pattern file from `references/patterns/` ONLY when the trigger condition matches your current task AND no anti-trigger applies. Instead Use lists unverified candidates: only consider one when its own trigger matches and none of its exclusions apply. Otherwise use standard practice.

| Pattern | Category | Load When (Trigger) | Skip When (Anti-Trigger) | Instead Use | Reference |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Ordered locator fallback ending in positional invariant | `error_resilience` | One action renders in several markup shapes | Markup is uniform — one semantic selector suffices | — | [`01-ordered-locator-fallback-positional-invariant.md`](references/patterns/01-ordered-locator-fallback-positional-invariant.md) |
| Register waitForResponse before goto, not networkidle | `testing_verification` | Lazy-loaded SPA routes where the view fires its data fetch after initial… | The page state is rendered server-side or synchronously from the initial document,… | — | [`02-wait-on-response-not-networkidle.md`](references/patterns/02-wait-on-response-not-networkidle.md) |

## Quick Transferable Rules
- **Ordered locator fallback ending in positional invariant**: For a control that renders in multiple shapes, try semantic locators in a fixed order with count-guarded early returns, end with a positional fallback that encodes the layout…
- **Register waitForResponse before goto, not networkidle**: When assertions depend on a lazy view's fetch, register waitForResponse for that exact method+URL+ok response before navigating, and await it instead of…
