# Prefetch bytes before asking consent

- **Category**: `architecture`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
An install flow serializes slow downloads behind user decisions: nothing downloads until Install, then gigabytes transfer while the user waits. Yet privileged work cannot start early: it needs a password and consent.

## Default Approach (And Why It Breaks)
Download everything after the click (gigabytes behind a spinner), or pre-run the whole install (privileged changes before consent).

## Repository Pattern
The flow splits byte acquisition from privileged action. When the first setup screen shows, all downloads start at once into a disk cache: none of the bytes needs an engine, password, sign-in, or licence to download, only to be used. The Podman package is downloaded but never installed early; installation waits for Install and the explained Continue. Install then finds the artifacts already verified in cache.

## Verified Source Evidence
**`desktop/src-tauri/src/early_downloads.rs` (Lines 4–8)**
```rust
Nothing used to download until Install was clicked, and then one item after another. On a new Mac
that was Podman's package, the password, then the 937 MB engine machine image from quay.io with no
progress shown, then 1.1 GB of OpenBot's images. None of those bytes needs an engine, a password, a
sign-in or the licence to download, only to be used. So when Welcome shows, this starts them all at
once, into a cache on disk, and Install finds them there:
```

**`desktop/src-tauri/src/early_downloads.rs` (Lines 21–23)**
```rust
Nothing here asks for anything. The Podman package is downloaded, never installed: installing it
needs the person's password, and that waits for Install and the explained Continue
(`install::GoAhead`).
```

## Trade-Offs

* Bandwidth and disk are spent for users who abandon setup.
* Prefetched artifacts can go stale if the user idles on the first screen.
* Every step must be classified as byte-only vs privileged.

## When to Apply

* Setup has long downloads that need no credentials or consent to fetch.
* Users spend real time on early screens before committing.
* Privileged steps are cleanly separable from fetching their inputs.

## Anti-Triggers (Do NOT Apply When)

* Downloads themselves are metered, huge, and unlikely to be used (low conversion).
* Fetching requires the very credentials consent would grant.
* Artifacts change so fast that early copies are usually stale.
