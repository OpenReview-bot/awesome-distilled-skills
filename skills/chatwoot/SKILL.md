---
name: "chatwoot"
description: "Engineering playbook distilled from chatwoot (javascript, production). Use when designing or reviewing api_boundary where Multi-surface frontend (dashboard, widget, survey, v3) built with Vite from one app/javascript tree."
---

# chatwoot Engineering Playbook

- **Source**: [`chatwoot/chatwoot`](https://github.com/chatwoot/chatwoot) @ `228f932d` (by [@chatwoot](https://github.com/chatwoot))
- **Maturity**: `production`
- **Operating Context**: Multi-surface frontend (dashboard, widget, survey, v3) built with Vite from one app/javascript tree; Security triage automation runs unattended on a schedule against GitHub, Linear, Discord, and Slack APIs; Advisory payloads from GitHub are sparse and inconsistently populated across records; Multi-tenant: requests and caches are scoped to the account id in the /app/accounts/:id route; Reference lists (inboxes, labels, teams) are read constantly but change rarely

## Pattern Decision Table
Load a pattern file from `references/patterns/` ONLY when the trigger condition matches your current task AND no anti-trigger applies. Instead Use lists unverified candidates: only consider one when its own trigger matches and none of its exclusions apply. Otherwise use standard practice.

| Pattern | Category | Load When (Trigger) | Skip When (Anti-Trigger) | Instead Use | Reference |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Filter semantics for polymorphic assignees: presence vs identity | `api_boundary` | Filters over polymorphic owners (user vs bot vs service) sharing an id space | All assignees are one type with globally unique ids | — | [`01-polymorphic-assignee-filter-semantics.md`](references/patterns/01-polymorphic-assignee-filter-semantics.md) |

## Quick Transferable Rules
- **Filter semantics for polymorphic assignees: presence vs identity**: For polymorphic owners, gate identity comparisons on owner type: presence checks span all types, but equal/not-equal against a specific identity excludes other types entirely.
