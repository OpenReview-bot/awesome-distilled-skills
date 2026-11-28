# Rebuild XML indexes when restoring a project snapshot

- **Category**: `state_management`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
Reparsing a historical XML snapshot creates new elements. Cached tracks, bin references, insertion offsets, and parent links still belong to the previous tree until rebuilt.

## Default Approach (And Why It Breaks)
Replace only the root with the parsed snapshot. Commands using cached elements can then mutate detached nodes or insert using positions computed for a different revision.

## Repository Pattern
Undo and redo capture the outgoing tree on the opposite stack. Each restores the chosen snapshot by clearing the process-wide parent map, reparsing the XML, registering the restored tree, and resolving derived references. Resolution recalculates the bin, timeline, playlist references, generated clip lookups, and insertion indices. This sequence depends on the documented single-session CLI and REPL lifecycle.

## Verified Source Evidence
**`shotcut/agent-harness/cli_anything/shotcut/core/session.py` (Lines 52–59)** *(excerpt condensed)*
```python
    Single-session architecture: there is always exactly one Session per process.
    - CLI one-shot mode: cli() creates one Session, runs one command, exits.
    - REPL mode: the REPL loop holds one Session. Running `new` or `open`
      replaces the current project inside that session — the old project is
      discarded. There is no way to have multiple concurrent sessions in one
      process, so cached node references (main_bin, main_tractor, _track_playlists,
      etc.) never become stale due to a different session's edits.

// ... [condensed for token budget]
```

**`shotcut/agent-harness/cli_anything/shotcut/core/session.py` (Lines 110–117)** *(excerpt condensed)*
```python
    def undo(self) -> bool:
        """Undo the last operation. Returns True if successful."""
        if not self._undo_stack:
            return False
        self._redo_stack.append(self._snapshot())
        prev = self._undo_stack.pop()
        mlt_xml._clear_parent_map()
        self.root = _defused_fromstring(prev)
// ... [condensed for token budget]
```

**`shotcut/agent-harness/cli_anything/shotcut/core/session.py` (Lines 136–143)** *(excerpt condensed)*
```python
    def _resolve_refs(self) -> None:
        self.main_bin = mlt_xml.find_element_by_id(self.root, "main_bin")
        self.main_tractor = mlt_xml.get_main_tractor(self.root)
        self._track_playlists = []
        if self.main_tractor is not None:
            for track in mlt_xml.get_tractor_tracks(self.main_tractor):
                pid = track.get("producer")
                pl = mlt_xml.find_element_by_id(self.root, pid) if pid else None
// ... [condensed for token budget]
```

## Trade-Offs

* Full XML serialization, parsing, and reindexing make checkpoint and restore costs grow with project size.
* Caches stay outside history, but the restore path must cover every structure derived from element identity.
* Generated clip IDs are rebuilt from bin order, so external consumers that persist those IDs need a separate identity contract.

## When to Apply

* A single active document can be snapshotted cheaply enough, and undo replaces a tree with caches derived from node identity.

## Anti-Triggers (Do NOT Apply When)

* Multiple live trees share the same process-global index, so a clear during one restore would invalidate another document.
* External callers retain node handles across undo, so reconstructing the tree breaks their handles.
* Snapshots and reindexing exceed the latency budget for large documents with frequent small edits.
