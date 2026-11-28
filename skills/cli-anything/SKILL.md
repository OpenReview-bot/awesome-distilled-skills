---
name: cli-anything
description: Engineering playbook distilled from CLI-Anything (python, production). Use when designing or reviewing api_boundary, state_management where Shotcut documents one editing session per process. Its REPL replaces the active project, and its XML….
---

# CLI-Anything Engineering Playbook

- **Source**: [`HKUDS/CLI-Anything`](https://github.com/HKUDS/CLI-Anything) @ `34f51953` (by [@HKUDS](https://github.com/HKUDS))
- **Maturity**: `production`
- **Operating Context**: Shotcut documents one editing session per process. Its REPL replaces the active project, and its XML parent map is process-global.; n8n workflow writes face closed schemas at both the body and settings levels, with writable fields varying by server version.; CLI-Hub must support long catalogs on memory-constrained iPhones while preserving exact shortest-column balancing on desktop.; FreeCAD must open older JSON documents that omit collections introduced by newer workbenches.

## Pattern Decision Table
Load a pattern file from `references/patterns/` ONLY when the trigger condition matches your current task AND no anti-trigger applies. This playbook is additive guidance: if a task falls outside these patterns or triggers an anti-trigger, proceed normally using standard engineering practices.

| Pattern | Category | Load When (Trigger) | Skip When (Anti-Trigger) | Reference |
| :--- | :--- | :--- | :--- | :--- |
| Preserve workflow state locally and project writes to the API schema | `api_boundary` | Read and write schemas differ, local snapshots need broader state, and the endpoint distinguishes field omission from an explicit clear. | The write API clears existing values on omission, making this projection unsafe for updates built from partial input. | [`01-workflow-local-wire-projections.md`](references/patterns/01-workflow-local-wire-projections.md) |
| Rebuild XML indexes when restoring a project snapshot | `state_management` | A single active document can be snapshotted cheaply enough, and undo replaces a tree with caches derived from node identity. | Multiple live trees share the same process-global index, so a clear during one restore would invalidate another document. | [`02-rebind-indexes-on-tree-restore.md`](references/patterns/02-rebind-indexes-on-tree-restore.md) |

## Quick Transferable Rules
- **Preserve workflow state locally and project writes to the API schema**: When a closed write schema rejects fields present in reads, project at the write call, preserve explicit clears for nullable fields, and keep restorable state in local artifacts.
- **Rebuild XML indexes when restoring a project snapshot**: When undo reparses a document tree, rebuild parent links and all node-derived indexes before the next command can use the restored root.
