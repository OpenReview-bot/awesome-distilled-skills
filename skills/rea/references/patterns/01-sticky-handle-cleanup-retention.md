# Sticky Resource Close State Machine with Observation Retention

- **Category**: `error_resilience`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
Cleanup failures on open OS resources can invalidate file descriptors while hiding earlier successful read observations needed for diagnostic auditing.

## Default Approach (And Why It Breaks)
Using standard try-finally blocks that blindly call close() on descriptors, erasing operation results when cleanup fails and corrupting state on retry.

## Repository Pattern
OwnedFileHandle implements a 4-state machine (`open`, `closing`, `closed`, `failed`) that latches invalidation (`fd < 0`) permanently. If close fails, RegularFileCleanupFailure wraps the cleanup error alongside the completed operation value so physical reads are preserved.

## Verified Source Evidence
**`src/filesystem/OwnedFileHandle.ts` (Lines 28–41)** · Commit `8baba2f4`
```ts
  close(): Promise<void> {
    if (this.#state.kind === "closed") return Promise.resolve();
    if (this.#state.kind === "closing") return this.#state.attempt;
    if (this.#state.kind === "failed") return Promise.reject(this.#state.cause);
    if (this.handle.fd < 0) {
      const cause = new OwnedFileHandleError("handle_invalidated");
      this.#state = { kind: "failed", cause };
      return Promise.reject(cause);
    }

    const attempt = Promise.resolve().then(() => this.#attemptClose());
    this.#state = { kind: "closing", attempt };
    return attempt;
  }
```

**`src/filesystem/OwnedRegularFile.ts` (Lines 210–227)** · Commit `8baba2f4`
```ts
    const completionCancellation =
      outcome.kind === "completed" && options.signal?.aborted === true
        ? { reason: options.signal.reason }
        : undefined;
    // Retain the physical read outcome even if the caller cancelled during
    // close: consumers may need completed observations such as a file digest.
    const retention = retainOwner(options.retainFailedClose, owner);
    throw new RegularFileCleanupFailure({
      path,
      owner,
      outcome: retainedOutcome,
      cleanupCause,
      retention: retention.retention,
      retainedClose: retention.retainedClose,
      completionCancellation,
      operationFailure,
    });
  }
```

## Trade-Offs

* Wraps Node.js file system primitives in custom abstractions and error classes.
* Callers must unpack `RegularFileCleanupFailure` to inspect underlying read results.

## When to Apply

* Long-lived systems managing native file descriptors, sockets, or child processes under cancellation.

## Anti-Triggers (Do NOT Apply When)

* Ephemeral scripts where the runtime process exits immediately after task completion.
* Simple in-memory streams with no native file descriptor or OS handle backing.
