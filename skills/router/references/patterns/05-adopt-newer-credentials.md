# Adopt newer credentials on terminal refresh error

- **Category**: `error_resilience`
- **Maturity**: `production_proven`
- **Evidence**: `inferred_from_code`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
Terminal OAuth rejection normally disables the account; a concurrent successful refresh makes that punish a healthy credential.

## Default Approach (And Why It Breaks)
Mark reconnect-required on any terminal error; the loser's failure handling clobbers the winner's fresh credential.

## Repository Pattern
On terminal error, reload latest credentials; compare lease ID, token version, refresh-token bytes with starting state. If changed and latest usable, adopt it instead of disabling; a takeover worker also refuses to disable.

## Verified Source Evidence
**`internal/subscriptions/runtime.go` (Lines 353–368)**
```go
		latest, loadErr := r.store.LoadSubscriptionCredentials(ctx, owner, account.ID)
		if loadErr == nil && (latest.TokenRefreshLeaseID != leaseID || latest.TokenRefreshVersion != credentials.TokenRefreshVersion || !bytes.Equal(latest.RefreshToken, credentials.RefreshToken)) {
			if subscriptionCredentialAvailable(ctx, account.Provider, latest, r.clock()) && subscriptionAccessTokenUsable(latest, r.clock()) {
				return applySubscriptionCredentials(account, latest), r.releaseRefreshLease(ctx, owner, account.ID, leaseID, nil)
			}
			return Account{}, r.releaseRefreshLease(ctx, owner, account.ID, leaseID, errRefreshLeaseLost)
		}
		if loadErr != nil {
			log.Error("Failed to reload subscription credentials after terminal refresh failure", "err", loadErr)
			refreshErr = errors.Join(refreshErr, loadErr)
		}
		if holder.tookOver {
			log.Warn("Subscription credential refresh rejected on a taken-over lease; not disabling", "err", refreshErr)
			return Account{}, r.releaseRefreshLease(ctx, owner, account.ID, leaseID, errRefreshLeaseLost)
		}
	} else {
```

## Trade-Offs

* A reload plus three-way comparison on the error path
* Adoption trusts the store's latest row over local state

## When to Apply

* Concurrent refreshers racing on one credential
* Terminal handling that would disable shared accounts

## Anti-Triggers (Do NOT Apply When)

* Single-writer credentials with no concurrent refresh
* Errors proving the account is revoked for everyone
