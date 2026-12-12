---
name: "rea"
description: "Engineering playbook distilled from rea (typescript, production). Use when designing or reviewing error_resilience, memory_performance where Tool execution and telemetry must conform to strict Model Context Protocol (MCP) and CLI contract boundaries.."
---

# rea Engineering Playbook

- **Source**: [`morluto/rea`](https://github.com/morluto/rea) @ `8baba2f4` (by [@morluto](https://github.com/morluto))
- **Maturity**: `production`
- **Operating Context**: Tool execution and telemetry must conform to strict Model Context Protocol (MCP) and CLI contract boundaries.; Must preserve artifact integrity, cryptographic digests, and partial outputs despite unexpected provider timeouts or abort signals.; File descriptor and sub-process lifecycle tracking must prevent stale handle retries and handle leaks across cancellations.

## Pattern Decision Table
Load a pattern file from `references/patterns/` ONLY when the trigger condition matches your current task AND no anti-trigger applies. This playbook is additive guidance: if a task falls outside these patterns or triggers an anti-trigger, proceed normally using standard engineering practices.

| Pattern | Category | Load When (Trigger) | Skip When (Anti-Trigger) | Reference |
| :--- | :--- | :--- | :--- | :--- |
| Sticky Resource Close State Machine with Observation Retention | `error_resilience` | Long-lived systems managing native file descriptors, sockets, or child processes under cancellation. | Ephemeral scripts where the runtime process exits immediately after task completion. | [`01-sticky-handle-cleanup-retention.md`](references/patterns/01-sticky-handle-cleanup-retention.md) |
| Byte-Bounded Pagination with Single-Row Fallback | `memory_performance` | Paginating variable-sized structured data destined for LLM tool call responses or constrained network envelopes. | APIs with static uniform item sizes or unconstrained transport envelopes. | [`02-byte-bounded-row-pagination.md`](references/patterns/02-byte-bounded-row-pagination.md) |

## Quick Transferable Rules
- **Sticky Resource Close State Machine with Observation Retention**: Track resource teardown through an explicit state machine and bundle prior successful read values inside cleanup failure exceptions.
- **Byte-Bounded Pagination with Single-Row Fallback**: Calculate cumulative JSON byte length during row pagination and deliver exactly one oversized item when the first element cannot fit the budget.
