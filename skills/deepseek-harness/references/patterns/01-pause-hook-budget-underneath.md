# Pause a hook's deadline while the chain beneath it runs

- **Category**: `error_resilience`
- **Maturity**: `production_proven`
- **Evidence**: `inferred_from_code`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)

## Problem
A middleware chain that gives every hook a wall-clock budget must not charge a hook for time spent inside the hooks it delegates to, or a deep chain fails the outer hook while the inner work is still legitimately running.

## Default Approach (And Why It Breaks)
Wrap each hook invocation in its own setTimeout and race it against the hook promise. Because the hook's promise includes the whole downstream chain, every nested hook burns the parent's budget twice, and the outer hook times out first even when each individual hook is well inside its own limit.

## Repository Pattern
Each hook gets a BudgetClock that measures only time spent inside that hook. When the hook calls next(), the clock pauses and records the elapsed busy time, the chain beneath runs under its own clocks, and the clock resumes when that promise settles. The deadline is an unref'd timer re-armed from the remaining budget on resume, and the race is against that single rejecting promise, so a hook that finishes without calling next never has its timer firing later. A failing hook's .catch handler gets a separate BudgetClock with its own catchBudgetMs, so recovery work is metered separately from the original attempt.

## Verified Source Evidence
**`packages/experimental/claude-code-mods/src/chain.ts` (Lines 234–241)**
```ts
        clock.pause()
        state.beneath = runFrom(index + 1, e)
          .catch((error: unknown) => {
            state.beneathError = { error }
            throw error
          })
          .finally(() => { clock.resume() })
        return state.beneath
```

**`packages/experimental/claude-code-mods/src/chain.ts` (Lines 87–95)**
```ts
  pause(): void {
    if (this.stopped) return
    this.pauses += 1
    if (this.busySince !== undefined) {
      this.spent += this.now() - this.busySince
      this.busySince = undefined
    }
    this.disarm()
  }
```

**`packages/experimental/claude-code-mods/src/chain.ts` (Lines 115–125)**
```ts
  private arm(): void {
    this.disarm()
    const remaining = this.remainingMs
    this.timer = setTimeout(() => {
      this.stopped = true
      this.busySince = undefined
      this.spent = this.ms
      this.deadline.reject(new HookTimeoutError(this.ms))
    }, remaining)
    this.timer.unref()
  }
```

## Trade-Offs

* Every hook costs an AbortSignal-adjacent controller, a timer and a promise race, which is measurable in a hot event path.
* Budget accounting assumes the hook awaits the promise it gets from next(); a hook that starts next() and returns without awaiting it is charged only until it returns.

## When to Apply

* Third-party middleware hooks run inside a shared event and one slow hook must not consume the whole event's time.
* Hooks legitimately call the rest of the chain, so naive per-hook timeouts would double-count nested work.

## Anti-Triggers (Do NOT Apply When)

* The chain is fixed, first-party code with no untrusted hooks, where a single overall deadline is simpler and sufficient.
* Hooks are expected to run detached work after returning, where pausing the clock would hide the real cost instead of attributing it.
