# Byte-Bounded Pagination with Single-Row Fallback

- **Category**: `memory_performance`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
Variable-length disassembly, AST nodes, or string lists can easily exceed LLM context windows or transport size ceilings even with modest item limits.

## Default Approach (And Why It Breaks)
Paginating by element count alone (`items.slice(offset, offset + limit)`), causing oversized payloads and tool call rejection when rows contain large text/code.

## Repository Pattern
`selectByteBoundedViewRows` accounts for envelope overhead and dynamically tests serialized JSON byte size per row. If the budget is exhausted, it marks `byte_limited = true`. If the first row alone exceeds the budget, `selectByteBoundedViewRowsWithSingleRowFallback` falls back to returning a single oversized row rather than throwing.

## Verified Source Evidence
**`src/domain/analysisView/byteBoundedViewRows.ts` (Lines 87–98)** · Commit `8baba2f4`
```ts
  const selected: Row[] = [];
  let byteLimited = false;
  /** Admit one projected row, or end the page; false refuses the page. */
  const admit = (row: Row): boolean => {
    if (!budget.admit(row as unknown as JsonValue)) {
      if (selected.length === 0) return false;
      byteLimited = true;
      return true;
    }
    selected.push(row);
    return true;
  };
```

**`src/domain/analysisView/byteBoundedViewRows.ts` (Lines 135–148)** · Commit `8baba2f4`
```ts
): ByteBoundedRows<Row> => {
  const page = selectByteBoundedViewRows(rows, view, selection, owner);
  if (page.ok) return page.value;
  return {
    ...selectViewRows(
      rows,
      { ...view, limit: 1 },
      selection.matches,
      selection.project,
      selection.candidateIndices,
    ),
    byte_limited: true,
  };
};
```

## Trade-Offs

* Incurs JSON byte-length calculation overhead per projected row.
* Consumers must handle variable returned row counts and monitor `byte_limited`.

## When to Apply

* Paginating variable-sized structured data destined for LLM tool call responses or constrained network envelopes.

## Anti-Triggers (Do NOT Apply When)

* APIs with static uniform item sizes or unconstrained transport envelopes.
* Pure backend processing where memory and network payloads are unbounded.
