# Gate stream reconnection on the consumer accepting the new baseline

- **Category**: `api_boundary`
- **Maturity**: `production_proven`
- **Evidence**: `inferred_from_code`
- **Novelty Audit**: `4/5` (Transferability: `4/5`)

## Problem
A logical stream carried over a connection that drops must resume without replaying data the consumer already accepted, and without silently ending when the drop happened before the consumer had a usable baseline.

## Default Approach (And Why It Breaks)
Retry the stream on any error with a fixed attempt budget, restarting the source from the beginning. Consumers see duplicates after every reconnect, a normal end and a transport loss are treated the same way, and a reconnect that opens before the replacement connection is ready interleaves the stream's opening items with the connection's own readiness signal.

## Repository Pattern
Each physical attempt is a numbered generation with its own AbortController, combined with the stream lifetime through AbortSignal.any. Items are yielded with their generation and an accept() callback: calling it marks that generation's opening baseline as validated and resets the attempt counter. When a generation ends, a domain-supplied ended(accepted) decides the outcome, so an unaccepted end is a retryable carrier loss while an accepted one is terminal. On a retryable failure the failed generation is aborted before the retry wait, so its items stop being valid at failure time; a whole-socket loss spends no retry because every stream on that socket failed together; and the retry waits for the connection to publish a generation other than the lost one instead of reopening early. Terminal escapes are re-wrapped as protocol errors so consumers discriminate by code.

## Verified Source Evidence
**`packages/api/gateway/src/client/remote-stream.ts` (Lines 119–135)**
```ts
          for await (const value of this.options.open(signal)) {
            if (isAborted(this.lifetime.signal)) return
            if (revision !== this.revision) break
            yield {
              generation: generationId,
              value,
              signal,
              accept: () => {
                if (this.generationAbort !== generationAbort || revision !== this.revision) return
                accepted = true
                attempt = 0
              },
            }
          }
          if (isAborted(this.lifetime.signal)) return
          if (revision !== this.revision) continue
          throw this.options.ended(accepted)
```

**`packages/api/gateway/src/client/remote-stream.ts` (Lines 142–146)**
```ts
          // A socket loss spends no retry: every stream on the socket fails with it.
          if (!(error instanceof RemoteStreamSocketLostError)) attempt++
          // The failed generation's items stop being valid now, not when the retry wait ends; restart() still
          // interrupts the wait through its own controller.
          generationAbort.abort(new Error(`${this.options.name} generation ended`))
```

## Trade-Offs

* Every item carries a generation number, a cancellation signal and an accept callback, which widens the type every consumer must handle.
* Correctness depends on the domain layer calling accept() at the right moment; forgetting it turns every normal end into a reconnect loop.

## When to Apply

* A long-lived logical stream is carried over a connection that reconnects underneath it.
* Duplicate delivery is unacceptable, or the consumer needs a validated snapshot before the stream is considered resumed.

## Anti-Triggers (Do NOT Apply When)

* The transport is reliable within a session, where a plain async iterator with one abort signal is enough.
* The stream is a bounded request whose replay is cheap and idempotent, where restarting from the beginning is simpler and safer.
