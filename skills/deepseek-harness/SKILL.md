---
name: "deepseek-harness"
description: "Engineering playbook distilled from deepseek-harness (typescript, production). Use when designing or reviewing error_resilience, api_boundary where Mods are third-party code loaded into the same process, so a misbehaving hook must be skipped…."
---

# deepseek-harness Engineering Playbook

- **Source**: [`deepseek-ai/deepseek-harness`](https://github.com/deepseek-ai/deepseek-harness) @ `bb6cdc38` (by [@deepseek-ai](https://github.com/deepseek-ai))
- **Maturity**: `production`
- **Operating Context**: Mods are third-party code loaded into the same process, so a misbehaving hook must be skipped rather than allowed to fail the event.; The browser client reconnects to a desktop host over a carrier that drops; a logical stream must survive the drop without replaying already-accepted data.; Everything is a plugin, so state and timers created by one plugin must disappear when that plugin or its session unloads.

## Pattern Decision Table
Load a pattern file from `references/patterns/` ONLY when the trigger condition matches your current task AND no anti-trigger applies. This playbook is additive guidance: if a task falls outside these patterns or triggers an anti-trigger, proceed normally using standard engineering practices.

| Pattern | Category | Load When (Trigger) | Skip When (Anti-Trigger) | Reference |
| :--- | :--- | :--- | :--- | :--- |
| Pause a hook's deadline while the chain beneath it runs | `error_resilience` | Third-party middleware hooks run inside a shared event and one slow hook must not consume the whole event's time. | The chain is fixed, first-party code with no untrusted hooks, where a single overall deadline is simpler and sufficient. | [`01-pause-hook-budget-underneath.md`](references/patterns/01-pause-hook-budget-underneath.md) |
| Run the chain beneath once and attribute each failure to its owner | `error_resilience` | Untrusted middleware can answer, short-circuit, or wrap the rest of a chain, and repeated side effects are unacceptable. | Hooks are pure transformations with no side effects, where double-running the chain is harmless and the extra bookkeeping is not worth it. | [`02-single-run-beneath-failure-ownership.md`](references/patterns/02-single-run-beneath-failure-ownership.md) |
| Gate stream reconnection on the consumer accepting the new baseline | `api_boundary` | A long-lived logical stream is carried over a connection that reconnects underneath it. | The transport is reliable within a session, where a plain async iterator with one abort signal is enough. | [`03-generation-acceptance-gated-reconnect.md`](references/patterns/03-generation-acceptance-gated-reconnect.md) |

## Quick Transferable Rules
- **Pause a hook's deadline while the chain beneath it runs**: When hooks in a chain delegate downward, meter each hook's budget only while it is running: pause the clock around the call into the rest of the chain and resume when it settles, so nested work is charged once, to the hook that actually ran it.
- **Run the chain beneath once and attribute each failure to its owner**: Make next() single-shot and keep one shared record of what already ran beneath a hook, then attribute a failure by identity: engine errors rethrow, refused rewrites belong to the hook, and a catch handler reuses the recorded beneath run instead of starting another.
- **Gate stream reconnection on the consumer accepting the new baseline**: Give each reconnection attempt its own generation with its own abort controller, and let the consumer mark the opening item as accepted: a drop before acceptance is retryable, a drop after it is a real end, and the failed generation is invalidated before waiting for the replacement.
