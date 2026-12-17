# Transfer scratch ownership only for complete accepted intersections

- **Category**: `memory_performance`
- **Maturity**: `experimental_technique`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `4/5` (Transferability: `4/5`)

## Problem
For many pairs of equal-length packed bitmaps, retain every intersection meeting inclusive threshold K with its exact cardinality and complete bitmap for deferred traversal. Most pairs fail. Design a memory-efficient kernel and caller, edge cases and differential tests.

## Default Approach (And Why It Breaks)
Allocate a complete bitmap for every pair and discard most of them, or reuse a buffer and accidentally expose stale tail words after a short-circuited computation.

## Repository Pattern
Fuse intersection, writes to caller-owned scratch, and popcount. After each chunk, reject only when the observed count plus the maximum possible population of the untouched words is strictly below K. Rejected scratch may be partly stale and is unobservable. Each accepted pass writes every word, so immediately swap its complete allocation into the retained child, replacing scratch for the next pair without cloning the payload. In new Rust code prefer checked slices and an explicit Rejected/Accepted result: a zero sentinel can mean a nonzero count below the threshold.

## Verified Source Evidence
**`src/eclat.rs` (Lines 43–62)** · Commit `974d6b8c0acd77d03ccf891b0dd67fed18ed2166`
```rust
        while i < n {
            let end = (i + CHUNK).min(n);
            let mut chunk_count = 0u64;
            for j in i..end {
                let v = unsafe { *self_blocks.get_unchecked(j) & *other_blocks.get_unchecked(j) };
                unsafe { *out_blocks.get_unchecked_mut(j) = v; }
                chunk_count += v.count_ones() as u64;
            }
            count += chunk_count;
            // Each remaining u128 block covers 128 transactions.
            // On early exit we deliberately leave `out` blocks beyond `end`
            // untouched: the caller only reads `out` when count >= min_count,
            // in which case every block was written (no early exit occurred).
            let remaining_max = ((n - end) * 128) as u64;
            if count + remaining_max < min_count {
                return 0;
            }
            i = end;
        }
        count
```

**`src/eclat.rs` (Lines 94–103)** · Commit `974d6b8c0acd77d03ccf891b0dd67fed18ed2166`
```rust
                for (item_b, _, bs_b) in &active_items[i + 1..] {
                    let c = bs_a.intersect_count_into(bs_b, &mut scratch, min_count);
                    if c >= min_count {
                        // Swap scratch with a fresh buffer instead of cloning
                        let mut fresh = BitSet {
                            blocks: vec![0u128; n_blocks],
                        };
                        std::mem::swap(&mut scratch, &mut fresh);
                        next_active.push((*item_b, c, fresh));
                    }
```

## Trade-Offs

* A loose bound may save no work for dense or close-to-threshold candidates.
* Accepted results still need one owned bitmap allocation each.

## When to Apply

* Many same-width bitmap pairs fail an exact inclusive cardinality threshold and accepted masks outlive the current loop turn.

## Anti-Triggers (Do NOT Apply When)

* If rejected candidates require exact counts or masks, complete the pass for every pair.
* If results share mutable scratch or matching widths and valid padding are not enforced, do not use this contract.
* For a zero threshold, no early rejection is possible; still overwrite the complete bitmap.
