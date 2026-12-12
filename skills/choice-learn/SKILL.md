---
name: "choice-learn"
description: "Engineering playbook distilled from choice-learn (python, research_prototype). Use when designing or reviewing memory_performance where Batch tensors retain observation and item axes.."
---

# choice-learn Engineering Playbook

- **Source**: [`artefactory/choice-learn`](https://github.com/artefactory/choice-learn) @ `9af332f9` (by [@artefactory](https://github.com/artefactory))
- **Maturity**: `research_prototype`
- **Operating Context**: Batch tensors retain observation and item axes.; Availability masks are binary; item outputs keep their original width.

## Pattern Decision Table
Load a pattern file from `references/patterns/` ONLY when the trigger condition matches your current task AND no anti-trigger applies. This playbook is additive guidance: if a task falls outside these patterns or triggers an anti-trigger, proceed normally using standard engineering practices.

| Pattern | Category | Load When (Trigger) | Skip When (Anti-Trigger) | Reference |
| :--- | :--- | :--- | :--- | :--- |
| Expand feature IDs by original column, not by output offset | `memory_performance` | Shuffled item batches mix repeated vectors and scalar columns. | Consumers accept raw IDs and own the embedding lookup. | [`01-splice-by-source-column.md`](references/patterns/01-splice-by-source-column.md) |

## Quick Transferable Rules
- **Expand feature IDs by original column, not by output offset**: Splice lookups by source position. Advance by the number of keys consumed, never by the width of their replacement vectors.
