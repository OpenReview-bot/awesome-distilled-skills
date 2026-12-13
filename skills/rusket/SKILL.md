---
name: "rusket"
description: "Use when an exact bitmap intersection filter rejects many equal-width pairs and accepted masks need independent ownership for later traversal. Skip when rejected masks or counts are needed, or results must live in one contiguous arena."
---

# rusket Engineering Playbook

- **Source**: [`bmsuisse/rusket`](https://github.com/bmsuisse/rusket) @ `974d6b8c` (by [@bmsuisse](https://github.com/bmsuisse))
- **Maturity**: `research_prototype`
- **Operating Context**: Bitmap intersections use equal-length packed words, and accepted masks must outlive the next iteration; Callers apply an inclusive cardinality threshold and discard rejected masks without observing scratch

## Pattern Decision Table
Load a pattern file from `references/patterns/` ONLY when the trigger condition matches your current task AND no anti-trigger applies. This playbook is additive guidance: if a task falls outside these patterns or triggers an anti-trigger, proceed normally using standard engineering practices.

| Pattern | Category | Load When (Trigger) | Skip When (Anti-Trigger) | Reference |
| :--- | :--- | :--- | :--- | :--- |
| Transfer scratch ownership only for complete accepted intersections | `memory_performance` | Many same-width bitmap pairs fail an exact inclusive cardinality threshold and accepted masks outlive the current loop turn. | If rejected candidates require exact counts or masks, complete the pass for every pair. | [`01-threshold-gated-scratch-ownership.md`](references/patterns/01-threshold-gated-scratch-ownership.md) |

## Quick Transferable Rules
- **Transfer scratch ownership only for complete accepted intersections**: With a reusable intersection buffer, reject only when observed plus remaining capacity is strictly below K; never expose rejected scratch, and move the fully written allocation only on acceptance.
