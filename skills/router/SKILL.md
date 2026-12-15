---
name: "router"
description: "Engineering playbook distilled from router (go, production). Use when designing or reviewing memory_performance, architecture, concurrency where Committed streaming responses must never be replayed."
---

# router Engineering Playbook

- **Source**: [`weave-os/router`](https://github.com/weave-os/router) @ `eda50461` (by [@weave-os](https://github.com/weave-os))
- **Maturity**: `production`
- **Operating Context**: Committed streaming responses must never be replayed; Subscription OAuth tokens rotate and must persist; Sessions stay pinned for prompt-cache continuity; Tokenizers differ per provider family; Benchmarks cost money

## Pattern Decision Table
Load a pattern file from `references/patterns/` ONLY when the trigger condition matches your current task AND no anti-trigger applies. Instead Use lists unverified candidates: only consider one when its own trigger matches and none of its exclusions apply. Otherwise use standard practice.

| Pattern | Category | Load When (Trigger) | Skip When (Anti-Trigger) | Instead Use | Reference |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Learn tokenizer ratios from paired large prompts | `memory_performance` | Switching a pinned session between tokenizers | Single-provider systems sharing one tokenizer | — | [`01-tokenizer-ratio-calibration.md`](references/patterns/01-tokenizer-ratio-calibration.md) |
| Resolve strategy by precedence, report header fate | `architecture` | Multi-tenant routing with header overrides | Single-strategy deployments with no override surface | — | [`02-strategy-resolution-outcomes.md`](references/patterns/02-strategy-resolution-outcomes.md) |
| Heartbeat the refresh lease, cancel on loss | `concurrency` | Distributed refresh of rotating credentials | Single-process refresh where a mutex suffices | — | [`03-refresh-lease-heartbeat.md`](references/patterns/03-refresh-lease-heartbeat.md) |
| Persist rotated tokens past request cancellation | `error_resilience` | Persisting rotated credentials, loss unrecoverable | Idempotent writes where losing the result costs nothing | — | [`04-persist-rotated-tokens.md`](references/patterns/04-persist-rotated-tokens.md) |
| Adopt newer credentials on terminal refresh error | `error_resilience` | Concurrent refreshers racing on one credential | Single-writer credentials with no concurrent refresh | — | [`05-adopt-newer-credentials.md`](references/patterns/05-adopt-newer-credentials.md) |
| Explicit trace headers win over propagation | `api_boundary` | Gateways stamping trace headers pre-handoff | Leaf services where local context is the only trace source | — | [`06-explicit-trace-headers-win.md`](references/patterns/06-explicit-trace-headers-win.md) |
| Ratio crediting | `testing_verification` | Publishing savings | Symmetric errors | — | [`07-cr.md`](references/patterns/07-cr.md) |
| Period pooling | `state_management` | Benchmark estimates | Single measurements | — | [`08-po.md`](references/patterns/08-po.md) |
| Trial guards | `testing_verification` | Pinned measurement | Direct provider calls | — | [`09-te.md`](references/patterns/09-te.md) |
| Event fetch | `api_boundary` | Windowed exports | Native filtering | — | [`10-ev.md`](references/patterns/10-ev.md) |
| Quality penalty | `testing_verification` | Cost comparisons | Partial scoring | — | [`11-ab.md`](references/patterns/11-ab.md) |
| Layer exit | `concurrency` | Exit animations | Static diagrams | — | [`12-ex.md`](references/patterns/12-ex.md) |
| Prior fallback | `state_management` | Stateful priors | Unsafe staleness | — | [`13-pr.md`](references/patterns/13-pr.md) |
| Join bounds | `concurrency` | Shared fetching | Unbounded waiting | — | [`14-fl.md`](references/patterns/14-fl.md) |
| Boot registry | `architecture` | Digest packages | Optional packages | — | [`15-bo.md`](references/patterns/15-bo.md) |
| Geometry parity | `architecture` | Geometry correctness | No layout contract | — | [`16-ac.md`](references/patterns/16-ac.md) |
| Admit first | `concurrency` | Deadline inference | Negligible costs | — | [`17-am.md`](references/patterns/17-am.md) |
| Warmup gate | `testing_verification` | Cold GPU starts | Unstable outputs | — | [`18-war.md`](references/patterns/18-war.md) |
| Exact inventory | `architecture` | Staged checkpoints | Directory caches | — | [`19-in.md`](references/patterns/19-in.md) |
| Engine lifecycle | `architecture` | GPU child engines | Pure-library engine | — | [`20-en.md`](references/patterns/20-en.md) |
| Purpose failover | `error_resilience` | Shared grammars | Different grammars | — | [`21-str.md`](references/patterns/21-str.md) |
| Committed streams | `concurrency` | Subscription pools | Buffered output | — | [`22-co.md`](references/patterns/22-co.md) |
| Arm strikes | `state_management` | Session pinning | Client failures | — | [`23-de.md`](references/patterns/23-de.md) |
| Decoder identity | `api_boundary` | Digest registries | Bytewise contracts | — | [`24-com.md`](references/patterns/24-com.md) |
