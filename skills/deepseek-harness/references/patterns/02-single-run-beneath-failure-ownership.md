# Run the chain beneath once and attribute each failure to its owner

- **Category**: `error_resilience`
- **Maturity**: `production_proven`
- **Evidence**: `inferred_from_code`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)

## Problem
A middleware chain where hooks may skip, retry or answer in place of the rest of the chain will run the same downstream work twice, or blame a hook for an error the engine beneath it raised, unless the chain tracks who started what and who owns the failure.

## Default Approach (And Why It Breaks)
Catch every hook error at the same level and continue with the next hook. A hook that already called next() makes the rest of the chain run twice, an engine failure inside the chain is swallowed as if the hook had failed, and a recovery handler re-runs work that already ran, so side effects repeat and the log blames the wrong component.

## Repository Pattern
Each hook's next() is single-shot: the first call records a promise and every later call returns it. On failure the chain separates three owners: an error raised by the engine beneath, tracked by object identity, is rethrown as the event's own failure; a rewrite refused by validateNext belongs to the hook even when the hook passed the rejection through; anything else is the hook's own and is reported once per failure kind, then skipped. The hook's .catch handler shares the same beneath state, so work the hook already started is handed back rather than re-run, and the event still awaits that beneath promise before it settles.

## Verified Source Evidence
**`packages/experimental/claude-code-mods/src/chain.ts` (Lines 254–261)** *(excerpt condensed)*
```ts
    try {
      const running = Promise.resolve().then(() => hook.hook(api, frozen, next as HookNext<unknown, unknown>) as R | Promise<R>)
      // An abandoned hook's later rejection is not an unhandled rejection.
      running.catch(() => {})
      const result = await Promise.race([running, clock.expired])
      // `null` is an answer (a surface drawn empty); only a hook that settles with no object at all is skipped.
      if (typeof result !== 'object') throw new NoResultError()
      // The hook answered; whatever it started beneath still runs to its end before the event settles.
// ... [condensed for token budget]
```

**`packages/experimental/claude-code-mods/src/chain.ts` (Lines 269–276)** *(excerpt condensed)*
```ts
    } catch (error: unknown) {
      state.abandoned = true
      // The engine beneath failed, not the hook: the failure is the event's own.
      if (state.beneathError !== undefined && error === state.beneathError.error) throw error
      // A refused rewrite is the hook's failure even when the hook let the rejection through unchanged.
      const failure = failureOf(state.refused !== undefined && error === state.refused.error ? state.refused.error : error)
      if (!hook.reported.has(failure.kind)) {
        hook.reported.add(failure.kind)
// ... [condensed for token budget]
```

## Trade-Offs

* The dispatch function carries mutable closure state whose correctness depends on ordering that is hard to read from outside.
* Answering from a hook or its catch handler still lets the engine beneath run to completion, so the event settles later.

## When to Apply

* Untrusted middleware can answer, short-circuit, or wrap the rest of a chain, and repeated side effects are unacceptable.
* Failures must be attributed to a specific layer for reporting or for retry decisions.

## Anti-Triggers (Do NOT Apply When)

* Hooks are pure transformations with no side effects, where double-running the chain is harmless and the extra bookkeeping is not worth it.
* The chain is short and linear with no catch or rewrite semantics, where a plain try/catch per hook is clearer.
