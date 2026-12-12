---
name: "hermes-agent"
description: "Engineering playbook distilled from hermes-agent (python, hybrid). Use when designing or reviewing api_boundary, error_resilience where Plugins run in-process and must not be able to act on agents they were not given,…."
---

# hermes-agent Engineering Playbook

- **Source**: [`NousResearch/hermes-agent`](https://github.com/NousResearch/hermes-agent) @ `0d114645` (by [@NousResearch](https://github.com/NousResearch))
- **Maturity**: `hybrid`
- **Operating Context**: Plugins run in-process and must not be able to act on agents they were not given, or hold a finished delegate alive by reference.; Shell hooks declared in config are arbitrary commands, so they must be consented to per command and per home before any event dispatches to them.; A long-lived gateway process must behave the same as a freshly started one when config or consent changes.

## Pattern Decision Table
Load a pattern file from `references/patterns/` ONLY when the trigger condition matches your current task AND no anti-trigger applies. This playbook is additive guidance: if a task falls outside these patterns or triggers an anti-trigger, proceed normally using standard engineering practices.

| Pattern | Category | Load When (Trigger) | Skip When (Anti-Trigger) | Reference |
| :--- | :--- | :--- | :--- | :--- |
| Hand plugins capability-signed handles instead of live agent objects | `api_boundary` | Third-party plugins call into a runtime that owns live, stateful objects they must not mutate or keep alive. | Callers are first-party code in the same package where the live object is the natural interface and there is no untrusted boundary. | [`01-capability-signed-plugin-handles.md`](references/patterns/01-capability-signed-plugin-handles.md) |
| Gate config-declared shell hooks behind a per-home consent allowlist | `error_resilience` | Configuration files can declare executable commands that run automatically on events. | The hooks are shipped inside the application and versioned with it, where consent prompts add friction without changing the trust boundary. | [`02-per-home-consent-allowlist-for-config-hooks.md`](references/patterns/02-per-home-consent-allowlist-for-config-hooks.md) |

## Quick Transferable Rules
- **Hand plugins capability-signed handles instead of live agent objects**: When a public API fronts live internal objects, return immutable value contracts with a signed capability bound to the caller's session, and re-verify that capability on every call instead of trusting the reference you handed out.
- **Gate config-declared shell hooks behind a per-home consent allowlist**: Treat executable config as untrusted input: key each entry by home, event, matcher and command, require an explicit allowlist entry per command before it runs, and give long-lived processes a sync path that re-reads both config and consent.
