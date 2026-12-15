# Explicit trace headers win over propagation

- **Category**: `api_boundary`
- **Maturity**: `production_proven`
- **Evidence**: `inferred_from_code`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
Injection overwriting caller-set headers breaks correlation with a gateway that stamped its own.

## Default Approach (And Why It Breaks)
Use the default propagator; it sets headers unconditionally, clobbering explicit caller headers and splitting traces.

## Repository Pattern
Inject writes into a throwaway MapCarrier, copying keys only where the real carrier is empty, so pre-set headers win; Extract/Fields delegate globally. WrapHTTPClient copies the client struct before swapping transport.

## Verified Source Evidence
**`internal/observability/transport.go` (Lines 16–23)**
```go
func WrapHTTPClient(client *http.Client) *http.Client {
	if client == nil {
		client = &http.Client{}
	}
	wrapped := *client
	wrapped.Transport = NewTracingTransport(client.Transport)
	return &wrapped
}
```

**`internal/observability/transport.go` (Lines 27–35)**
```go
func (explicitHeadersWin) Inject(ctx context.Context, carrier propagation.TextMapCarrier) {
	injected := propagation.MapCarrier{}
	otel.GetTextMapPropagator().Inject(ctx, injected)
	for key, value := range injected {
		if carrier.Get(key) == "" {
			carrier.Set(key, value)
		}
	}
}
```

## Trade-Offs

* Stale caller headers can shadow fresher context
* A small allocation per injection

## When to Apply

* Gateways stamping trace headers pre-handoff
* Clients shared across callers

## Anti-Triggers (Do NOT Apply When)

* Leaf services where local context is the only trace source
* Headers that must always reflect the current span
