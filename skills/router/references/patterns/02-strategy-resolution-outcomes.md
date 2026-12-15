# Resolve strategy by precedence, report header fate

- **Category**: `architecture`
- **Maturity**: `production_proven`
- **Evidence**: `inferred_from_code`
- **Novelty Audit**: `4/5` (Transferability: `4/5`)

## Problem
Strategy choice mixes plan profiles, persisted settings, beta rollouts, and headers; silent fallback hides misrouting.

## Default Approach (And Why It Breaks)
Read the header if present else config, ignoring authorization and beta liveness; bad overrides apply quietly or vanish.

## Repository Pattern
Precedence: plan profile wins, else PlanUnavailable if unselectable; then normalized persisted strategy, managed default for beta/empty, Unresolvable if base unselectable. Selectable excludes thread-classifying strategies; beta needs a live probe. Headers last: RetiredBeta, Unauthorized, Unselectable, Applied.

## Verified Source Evidence
**`internal/router/strategy_selection.go` (Lines 64–69)**
```go
func (p StrategyPolicy) Selectable(strategy Strategy) bool {
	if ClassifiesThreads(strategy) || !strategyAllowed(strategy, p.allowed) {
		return false
	}
	return !IsBetaStrategy(strategy) || (p.live != nil && p.live(strategy))
}
```

**`internal/router/strategy_selection.go` (Lines 71–89)**
```go
func (p StrategyPolicy) Resolve(in StrategyInputs) StrategyDecision {
	if in.PlanProfile {
		if !p.Selectable(in.PlanStrategy) {
			return StrategyDecision{Outcome: StrategyPlanUnavailable}
		}
		return StrategyDecision{Strategy: in.PlanStrategy}
	}
	strategy := NormalizeStrategy(string(in.Persisted))
	switch {
	case in.Managed && (IsBetaStrategy(strategy) || strategy == ""):
		strategy = p.managedDefaultStrategy
	case strategy == "":
		strategy = p.defaultStrategy
	}
	if !p.Selectable(strategy) {
		return StrategyDecision{Strategy: strategy, Outcome: StrategyUnresolvable}
	}
	return p.applyHeader(StrategyDecision{Strategy: strategy, RequestedHeader: string(NormalizeStrategy(in.Header))}, in)
}
```

**`internal/router/strategy_selection.go` (Lines 91–107)**
```go
func (p StrategyPolicy) applyHeader(decision StrategyDecision, in StrategyInputs) StrategyDecision {
	if decision.RequestedHeader == "" {
		return decision
	}
	requested := Strategy(decision.RequestedHeader)
	switch {
	case in.Managed && IsBetaStrategy(requested):
		decision.HeaderOutcome = StrategyHeaderRetiredBeta
	case !in.HeaderAuthorized:
		decision.HeaderOutcome = StrategyHeaderUnauthorized
	case !p.Selectable(requested):
		decision.HeaderOutcome = StrategyHeaderUnselectable
	default:
		decision.Strategy, decision.HeaderOutcome = requested, StrategyHeaderApplied
	}
	return decision
}
```

## Trade-Offs

* Callers handle typed outcomes, not a plain string
* Beta availability depends on probe accuracy

## When to Apply

* Multi-tenant routing with header overrides
* Gradual beta rollout to managed installs

## Anti-Triggers (Do NOT Apply When)

* Single-strategy deployments with no override surface
* Internal tools where any caller may pick any strategy
