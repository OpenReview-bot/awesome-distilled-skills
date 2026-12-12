# Hand plugins capability-signed handles instead of live agent objects

- **Category**: `api_boundary`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `4/5` (Transferability: `4/5`)

## Problem
A public plugin API for delegated subagents must let plugins start, poll, steer and cancel work without giving them a mutable reference to the runtime's own agent objects, and without letting one plugin reach another session's delegates.

## Default Approach (And Why It Breaks)
Return the live child agent object from the launch call and let plugins call methods on it. Plugins then depend on internal attributes, any plugin can drive any agent it can name, a finished delegate is kept alive by whatever reference a plugin holds, and a serialized reference from before a restart looks usable when it is not.

## Repository Pattern
The API exposes frozen dataclass contracts only: a launch request, a handle, status, terminal state, result. The handle carries a contract_version and an HMAC capability computed over the subagent id, the parent session id and the creation timestamp, so every later call re-verifies that the handle is well formed, that its capability matches, and that the record belongs to the active parent session before touching anything. Launch validates the request against rejection rules, refuses a duplicate correlation_id within one parent session, resolves credentials before creating the child, and records the child under a registry lock. The parent for the current turn is bound in a contextvar as a weakref, because context snapshots outlive the turn and a strong reference would pin finished delegates.

## Verified Source Evidence
**`agent/subagent_lifecycle.py` (Lines 306–313)** *(excerpt condensed)*
```python
        subagent_id = str(getattr(child, "_subagent_id", "") or "")
        if not subagent_id:
            raise SubagentLifecycleError("Hermes failed to assign a child identity.")
        created = time.time()
        handle = SubagentHandle(
            PUBLIC_CONTRACT_VERSION, subagent_id, parent_session_id, request.correlation_id, created,
            getattr(child, "provider", None), getattr(child, "model", None), getattr(child, "_delegate_role", request.role),
            int(getattr(child, "_delegate_depth", 1) or 1), self._capability(subagent_id, parent_session_id, created),
// ... [condensed for token budget]
```

**`agent/subagent_lifecycle.py` (Lines 449–452)**
```python
    def _capability(subagent_id: str, parent_session_id: Optional[str], created_at: float) -> str:
        value = f"{subagent_id}|{parent_session_id or ''}|{created_at:.6f}".encode()
        return hmac.new(_SECRET, value, hashlib.sha256).hexdigest()

```

**`agent/subagent_lifecycle.py` (Lines 166–171)**
```python
def bind_subagent_parent(parent_agent: Any):
    """Bind the host-owned parent for the current agent turn.

    Stored as a weakref: every asyncio Handle/Future scheduled from the turn
    (LSP reader loops, kernel pipes, ...) snapshots the Context, and those
    snapshots outlive the turn. A strong ref there pinned finished delegate
```

## Trade-Offs

* Every call pays a handle shape check and an HMAC comparison, and handles become opaque values callers must carry rather than objects they can inspect.
* Terminal results are retained only for a bounded period, so a plugin that polls too late gets UNKNOWN_HANDLE instead of the result it expected.

## When to Apply

* Third-party plugins call into a runtime that owns live, stateful objects they must not mutate or keep alive.
* A public API must stay stable while the internal implementation behind it changes.

## Anti-Triggers (Do NOT Apply When)

* Callers are first-party code in the same package where the live object is the natural interface and there is no untrusted boundary.
* Handles are passed between processes, where a signed token without a shared secret and a revocation story is worse than an opaque id looked up in a store.
