# Persist rotated tokens past request cancellation

- **Category**: `error_resilience`
- **Maturity**: `production_proven`
- **Evidence**: `inferred_from_code`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
Refresh rotates the token; cancellation before storing the rotated pair bricks the account.

## Default Approach (And Why It Breaks)
Save with the request context and retry every error; cancellation aborts the save and conflict retries repeat a doomed write.

## Repository Pattern
Saves under WithoutCancel, budget retryLimit*releaseTimeout+1s, attempts capped 2s, carrying lease ID and token version. Conflicts and not-found are permanent; other errors retry 3 times, 50-200ms backoff.

## Verified Source Evidence
**`internal/subscriptions/runtime.go` (Lines 270–276)**
```go
func (r *Runtime) persistRefreshedTokens(ctx context.Context, owner auth.SubscriptionOwner, account Account, holder refreshHolder, version int64, refreshed RefreshedToken) error {
	saveCtx, cancelSave := context.WithTimeout(context.WithoutCancel(ctx), refreshReleaseTimeout*refreshRetryLimit+time.Second)
	defer cancelSave()
	policy := backoff.NewExponentialBackOff()
	policy.InitialInterval = refreshWaitInitial
	policy.MaxInterval = refreshWaitMaximum
	attempt := 0
```

**`internal/subscriptions/runtime.go` (Lines 278–287)**
```go
		attempt++
		attemptCtx, cancel := context.WithTimeout(saveCtx, refreshReleaseTimeout)
		err := r.store.PersistSubscriptionTokens(attemptCtx, owner, account.ID, holder.leaseID, version,
			[]byte(refreshed.RefreshToken), []byte(refreshed.AccessToken), refreshed.ExpiresAt)
		cancel()
		if err == nil {
			return struct{}{}, nil
		}
		if errors.Is(err, auth.ErrSubscriptionRefreshConflict) || errors.Is(err, auth.ErrSubscriptionAccountNotFound) {
			return struct{}{}, backoff.Permanent(err)
```

## Trade-Offs

* Detached saves can outlive the triggering request
* Permanent classification must track store error semantics

## When to Apply

* Persisting rotated credentials, loss unrecoverable
* Version-checked writes where conflict means a rival won

## Anti-Triggers (Do NOT Apply When)

* Idempotent writes where losing the result costs nothing
* Saves the user explicitly cancelled and expects stopped
