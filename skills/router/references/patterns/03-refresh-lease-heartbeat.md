# Heartbeat the refresh lease, cancel on loss

- **Category**: `concurrency`
- **Maturity**: `production_proven`
- **Evidence**: `inferred_from_code`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
Refresh can outlast a short lease; a lapse lets another worker refresh too, conflicting rotated tokens.

## Default Approach (And Why It Breaks)
Use a generous fixed TTL; slow calls outlive it, or a crashed holder blocks refresh for the whole TTL.

## Repository Pattern
TTL 30s, heartbeat TTL/3; a compile-time array-index assertion fails the build if refresh timeout reaches TTL. Heartbeat extends under WithoutCancel 2s: transient errors log and continue; not-extended cancels refresh with cause errRefreshLeaseLost, checked after Refresh. Goroutine joined before returning.

## Verified Source Evidence
**`internal/subscriptions/runtime.go` (Lines 19–30)**
```go
const (
	refreshLeaseTTL           = 30 * time.Second
	refreshLeaseHeartbeat     = refreshLeaseTTL / 3
	refreshReleaseTimeout     = 2 * time.Second
	refreshWaitInitial        = 50 * time.Millisecond
	refreshWaitMaximum        = 200 * time.Millisecond
	refreshRetryLimit         = 3
	candidateExplorationEvery = 10
	candidateExplorationIdle  = 5 * time.Minute
)

var _ = [1]struct{}{}[RefreshHTTPTimeout/refreshLeaseTTL]
```

**`internal/subscriptions/runtime.go` (Lines 311–334)**
```go
				return
			case <-ticker.C:
			}
			extendCtx, cancelExtend := context.WithTimeout(context.WithoutCancel(ctx), refreshReleaseTimeout)
			extended, err := r.store.ExtendSubscriptionRefreshLease(extendCtx, owner, account.ID, leaseID, r.leaseTTL)
			cancelExtend()
			if err != nil {
				observability.FromContext(ctx).Warn("Failed to extend subscription refresh lease", "owner_id", owner.LogKey(), "account_id", account.ID, "provider", account.Provider, "err", err)
				continue
			}
			if !extended {
				cancelRefresh(errRefreshLeaseLost)
				return
			}
		}
	}()
	refreshed, err := r.refresher.Refresh(refreshCtx, account.Provider, refreshToken)
	close(stopHeartbeat)
	<-heartbeatDone
	if err != nil && errors.Is(context.Cause(refreshCtx), errRefreshLeaseLost) {
		return RefreshedToken{}, errRefreshLeaseLost
	}
	return refreshed, err
}
```

## Trade-Offs

* A goroutine plus store writes every 10s per refresh
* Transient errors rely on the next tick beating expiry

## When to Apply

* Distributed refresh of rotating credentials
* Long calls that must stay exclusive across workers

## Anti-Triggers (Do NOT Apply When)

* Single-process refresh where a mutex suffices
* Operations finishing far inside one short TTL
