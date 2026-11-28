# Preserve workflow state locally and project writes to the API schema

- **Category**: `api_boundary`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
n8n workflow reads include fields that create and update reject. Backups and diffs still need values such as activation and tags, and rollback needs explicit nulls for fields whose stored values must be cleared.

## Default Approach (And Why It Breaks)
Share a blacklist between exports and writes. New read-only fields leak into requests, and stripping every null causes rollback to retain values that the snapshot intended to clear.

## Repository Pattern
The local projection removes instance-specific fields while retaining state needed for comparison and restoration. The write projection filters by the API's writable keys and preserves null only for nullable fields such as pinData. It also filters dictionary-valued settings against a nested allowlist and supplies an empty settings object when settings is absent or filtered out as null. Other settings values pass through for server validation. The commit reports live export and import checks that preserved tags and pinned data.

## Verified Source Evidence
**`n8n/agent-harness/cli_anything/n8n/n8n_cli.py` (Lines 135–146)** · Commit `d71d4a24`
```python
    body = {
        k: v for k, v in data.items()
        if k in _API_WRITABLE_FIELDS and (v is not None or k in _API_NULLABLE_FIELDS)
    }
    settings = body.get("settings")
    if isinstance(settings, dict):
        body["settings"] = {k: v for k, v in settings.items() if k in _API_WRITABLE_SETTINGS}
    elif settings is None:
        body["settings"] = {}  # required by the schema; absent in older exports
    # Anything else is left untouched, so the server rejects it by name rather than
    # this quietly replacing what the caller wrote with an empty object.
    return body
```

**`n8n/agent-harness/cli_anything/n8n/n8n_cli.py` (Lines 149–156)** · Commit `d71d4a24`
```python
def _strip_server_fields(data: dict[str, Any]) -> dict[str, Any]:
    """Drop server-owned fields from a workflow kept locally.

    Unlike _clean_for_api this preserves state such as `active` and `tags`, which a
    backup has to record and a diff has to compare even though neither can be sent
    back through the workflow endpoint.
    """
    return {k: v for k, v in data.items() if k not in _INTERNAL_FIELDS}
```

## Trade-Offs

* The top-level and nested allowlists require maintenance as the upstream schema evolves.
* State managed by other endpoints requires follow-up operations during restoration.
* Defaulting missing or null settings to an empty object relies on this API's settings contract.

## When to Apply

* Read and write schemas differ, local snapshots need broader state, and the endpoint distinguishes field omission from an explicit clear.

## Anti-Triggers (Do NOT Apply When)

* The write API clears existing values on omission, making this projection unsafe for updates built from partial input.
* Clients must round-trip arbitrary extension fields through the same open write schema, making an allowlist silently lossy.
* Local artifacts are deliberately redacted and retaining read-only server fields would violate the export contract.
