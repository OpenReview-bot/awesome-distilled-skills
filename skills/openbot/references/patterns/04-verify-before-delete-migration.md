# Verify the copy before deleting the source

- **Category**: `error_resilience`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
Migrating a whole install ends with deleting the local copy. If the destination silently dropped data, deletion makes the loss permanent; dying mid-deletion may re-offer the destructive move.

## Default Approach (And Why It Breaks)
Copy, check transfer success, delete the source. Transfer success says bytes arrived, not that the destination's interpretation is complete.

## Repository Pattern
The move is a strict sequence: export with per-kind counts, transfer parts with per-part SHA-256 checks, apply on the destination, then verification that must say matches and, for every kind counted, destination-found plus deliberately-left-out must be at least the exported count. Nothing is removed unless verification passed; earlier failures leave the source untouched, and re-running is safe because a repeat import adds only what is missing. The commit point records the answer and switches the app before removal, so an interrupted removal never re-offers the move.

## Verified Source Evidence
**`desktop/src-tauri/src/move_to_cloud.rs` (Lines 13–16)**
```rust
5. Cloud: `getImportVerification`. It must say `matches`, and for every kind the export counted,
   what Cloud found plus what it left out on purpose must be at least what the export held.
6. Only then is the move kept (`Here::moved`: the answer recorded, the app switched to Cloud), and
   OpenBot removed from this computer (`Here::remove`), measured before and after.
```

**`desktop/src-tauri/src/move_to_cloud.rs` (Lines 18–21)**
```rust
NOTHING IS REMOVED UNLESS STEP 5 PASSED. Every failure before it returns a `Failure` and leaves this
computer exactly as it was; running the move again starts a new import, which Cloud makes safe to
repeat (an import of the same OpenBot adds only what isn't there yet). A failure while removing,
after the move was kept, is said in plain words (`Moved::left_behind`) and is not a failed move.
```

**`desktop/src-tauri/src/move_to_cloud.rs` (Lines 367–371)**
```rust
    /// The move is kept: the answer recorded and the app pointed at Cloud, before anything goes,
    /// so a removal cut short never offers the move again.
    fn moved(&mut self) -> Result<(), String>;
    /// OpenBot's software and data removed from this computer. What couldn't be, in plain words.
    fn remove(&mut self) -> Vec<String>;
```

## Trade-Offs

* Verification needs comparable counts on both sides, which both systems must produce.
* Deliberately-excluded items must be accounted explicitly or verification false-alarms.
* Keeping the source until verification doubles storage during the move.

## When to Apply

* A migration ends in deleting or decommissioning the source copy.
* The destination transforms data, so byte arrival does not prove completeness.
* The move may be interrupted and must be safely repeatable.

## Anti-Triggers (Do NOT Apply When)

* The source is kept indefinitely, so no destructive step needs gating.
* Data is trivially re-derivable, making loss cheap and verification wasteful.
* No trustworthy counts exist on either side to verify against.
