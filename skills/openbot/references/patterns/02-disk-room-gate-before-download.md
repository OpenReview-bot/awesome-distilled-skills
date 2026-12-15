# Gate downloads on total disk room

- **Category**: `memory_performance`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
An installer needs room for its downloads and the runtime footprint they grow into (a 40 GiB engine disk). Starting on a nearly full disk fails hours in.

## Default Approach (And Why It Breaks)
Check free space against download size alone, or start and let writes fail. The download fits but engine growth does not, so failure arrives after gigabytes of transfer.

## Repository Pattern
Before anything starts, free space is compared against the back end's need (40 GiB) plus the downloads together. With less free, nothing starts, the window shows the numbers, and the check re-runs every few seconds until there is room. A download stopped to hold for room is a distinct outcome (Failed::Held) carrying its kept bytes, separate from transient and permanent failures.

## Verified Source Evidence
**`desktop/src-tauri/src/early_downloads.rs` (Lines 38–40)**
```rust
grows. k3s's own line (evicting under 5% free) is measured inside that virtual disk, not here. With
less free than the back end needs and the downloads together, nothing starts, the window says so with
the numbers, and the check runs again every few seconds until there is room. The window says the
```

**`desktop/src-tauri/src/early_downloads.rs` (Lines 336–341)**
```rust
enum Failed {
    ForNow(String),
    ForGood(String),
    /// Stopped to hold for room (`wait_for_room`), with what it had kept: it carries on from there.
    Held,
}
```

## Trade-Offs

* Conservative totals can block installs that would have fit after cleanup.
* The free-space reading is a snapshot; other apps can consume room mid-download.
* Holding state must survive restarts for the resume to pay off.

## When to Apply

* Downloads are a down payment on a larger runtime footprint on the same disk.
* The user can free space and continue without restarting the whole flow.
* Partial progress is kept, so holding is cheaper than failing.

## Anti-Triggers (Do NOT Apply When)

* The runtime footprint is negligible next to the downloads themselves.
* The platform enforces quotas or sparse growth that make pre-checks meaningless.
* Nothing is resumable, so a hold state adds complexity without saving work.
