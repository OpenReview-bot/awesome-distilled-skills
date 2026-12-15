# Purpose failover

- **Category**: `error_resilience`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Evidence Class**: `test` (behavioral contract asserted by edge-case tests)
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
A failover walk can spend quota unauthorized or retry errors every same-family binding will reproduce.

## Default Approach (And Why It Breaks)
Retry the next binding on any error; unauthorized and schema-rejected calls still reach providers.

## Repository Pattern
Dispatch without Purpose returns ErrDispatchWithoutPurpose, winner -1, zero provider calls, empty body. A buffered 400 schema rejection surfaces as IsUpstreamSchemaRejection with zero fallback calls; same-family bindings compile the identical grammar, so rescue belongs to sibling gates.

## Verified Source Evidence
**`internal/proxy/fallback_test.go` (Lines 135–153)**
```go
func TestDispatchWithFallback_RejectsMissingPurposeBeforeAnyAttempt(t *testing.T) {
	primary := &fakeClient{name: "fireworks", outcomes: []fakeOutcome{{writeBytes: []byte("ok")}}}
	s := newServiceWithProviders(t, map[string]providers.Client{"fireworks": primary})

	rec := httptest.NewRecorder()
	winnerIdx, err := fallbackFor(s).Dispatch(context.Background(), dispatch.FailoverInputs{
		Writer:          rec,
		InitialDecision: router.Decision{Model: "deepseek/deepseek-v4-pro"},
		Bindings:        []catalog.ProviderBinding{{Provider: "fireworks"}},
		Attempt: func(ctx context.Context, d router.Decision, p dispatch.Upstream) error {
			return p.Proxy(ctx, d, providers.PreparedRequest{}, rec, httptest.NewRequestWithContext(ctx, http.MethodPost, "/v1/messages", nil))
		},
	})

	require.ErrorIs(t, err, dispatch.ErrDispatchWithoutPurpose)
	assert.Equal(t, -1, winnerIdx)
	assert.Equal(t, 0, primary.calls, "an unauthorized walk must never reach a provider")
	assert.Empty(t, rec.Body.String())
}
```

**`internal/proxy/fallback_test.go` (Lines 198–214)**
```go
// TestDispatchWithFallback_SchemaRejectionDoesNotFailoverCrossBinding pins the
// dispatch-loop boundary: a buffered 400 schema rejection stays non-failable in
// dispatchWithFallback (a same-family binding compiles the identical grammar).
// The cross-arm rescue for this class lives in the sibling/baseline gates, not
// here — see service.go's IsUpstreamSchemaRejection clauses.
func TestDispatchWithFallback_SchemaRejectionDoesNotFailoverCrossBinding(t *testing.T) {
	primary := &fakeClient{
		name: "fireworks",
		outcomes: []fakeOutcome{{err: &providers.UpstreamErrorResponse{
			Status: http.StatusBadRequest,
			Body:   []byte(`{"error":{"message":"Conflict in schema definitions for key ‘description’"}}`),
		}}},
	}
	fallback := &fakeClient{
		name:     "openrouter",
		outcomes: []fakeOutcome{{writeBytes: []byte("rescued")}},
	}
```

**`internal/proxy/fallback_test.go` (Lines 240–243)**
```go
	require.Error(t, err, "the 400 surfaces; dispatchWithFallback does not rescue it")
	assert.True(t, providers.IsUpstreamSchemaRejection(err), "the error is recognized as a schema rejection")
	assert.Equal(t, 0, fallback.calls, "no cross-binding failover within the dispatch loop")
}
```

## Trade-Offs

* Schema errors need rescue outside dispatch.
* Callers must supply an explicit purpose.

## When to Apply

* Shared grammars
* Failover loops that must not spend quota

## Anti-Triggers (Do NOT Apply When)

* Different grammars
* Purpose is implicit and cannot be forgotten by callers
