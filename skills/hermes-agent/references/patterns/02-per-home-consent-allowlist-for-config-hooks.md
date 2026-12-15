# Gate config-declared shell hooks behind a per-home consent allowlist

- **Category**: `error_resilience`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)

## Problem
Hooks declared in a config file are arbitrary shell commands that run on every matching tool event; a config copied into a repository, a second profile, or a reload must not be able to execute a command the user never approved.

## Default Approach (And Why It Breaks)
Register every hook found in config at startup and dispatch events to it. A cloned repository's config executes commands on the user's machine, an approval granted in one profile silently applies to another, and a long-lived gateway never picks up a revocation because it only reads config once.

## Repository Pattern
Each hook is identified by a key of home, event, matcher and command, and registration is tracked per key, so dropping one home's registrations leaves another profile's hooks wired. Consent is an on-disk allowlist of (event, command) pairs; a hook runs only when its pair is allowlisted or the user approves it now through an opt-in or a terminal prompt, and an approval that could not be saved is held in memory only, so a later revoke of a saved approval still takes effect. Long-lived processes call a sync function that re-registers configured and consented hooks and unregisters removed or revoked ones, so a gateway behaves as a fresh process would. A single guard decides whether this process runs hooks at all.

## Verified Source Evidence
**`agent/shell_hooks.py` (Lines 289–296)** *(excerpt condensed)*
```python
def _key(home_key: str, spec: ShellHookSpec) -> tuple[str, str, Optional[str], str]:
    return (home_key, spec.event, spec.matcher, spec.command)


def _wire(manager: Any, home_key: str, specs: list[ShellHookSpec]) -> list[ShellHookSpec]:
    """Register ``specs`` not yet wired for this home; caller holds ``_registered_lock``."""
    registered = []
    for spec in specs:
// ... [condensed for token budget]
```

**`agent/shell_hooks.py` (Lines 310–317)** *(excerpt condensed)*
```python
def _approved_pairs(approvals: list[Any]) -> set[tuple[str, str]]:
    return {(e["event"], e["command"]) for e in approvals
            if isinstance(e, dict) and isinstance(e.get("event"), str) and isinstance(e.get("command"), str)}


def allowlisted_pairs() -> set[tuple[str, str]]:
    return _approved_pairs(load_allowlist()["approvals"])

// ... [condensed for token budget]
```

**`agent/shell_hooks.py` (Lines 72–77)**
```python
def _forget_home_registrations(registry: set[tuple], lock: threading.Lock) -> None:
    """Drop the current home's keys only (shared with outbound webhooks): profile A's reload must not drop B."""
    home_key = _home_key()
    with lock:
        registry.difference_update({k for k in registry if k[0] == home_key})

```

## Trade-Offs

* Consent is keyed on the command string, so editing a command requires a new approval even when the change is cosmetic.
* In-memory-only approvals for unsaved consent mean a restart silently drops a hook the user thought they had enabled.

## When to Apply

* Configuration files can declare executable commands that run automatically on events.
* Multiple profiles or homes share one machine, or a long-lived process must honor config changes.

## Anti-Triggers (Do NOT Apply When)

* The hooks are shipped inside the application and versioned with it, where consent prompts add friction without changing the trust boundary.
* There is exactly one profile and no reload path, where a startup-only read of config is accurate.
