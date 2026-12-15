# Learn tokenizer ratios from paired large prompts

- **Category**: `memory_performance`
- **Maturity**: `production_proven`
- **Evidence**: `inferred_from_code`
- **Novelty Audit**: `4/5` (Transferability: `3/5`)

## Problem
Switching providers changes the tokenizer; raw estimates misjudge whether the prompt fits the target window.

## Default Approach (And Why It Breaks)
Apply a fixed conversion factor or trust the local estimate; both drift, causing overflow rejections or wasted headroom.

## Repository Pattern
Only 30k+ prompts within 2 minutes of another family's 30k+ prompt yield a ratio, stored reciprocally. ProjectedPrompt scales the newest estimate by prompt/estimate times the ratio, else floors (1.5, 1/1.8).

## Verified Source Evidence
**`internal/router/sessionpin/tokenizer_calibration.go` (Lines 64–82)**
```go
	next.Observations[family] = TokenizerObservation{Prompt: prompt, Estimate: estimate, ObservedAt: at}
	if prompt < TokenizerCalibrationMinPrompt {
		return next
	}
	for other, obs := range c.Observations {
		if other == family || obs.Prompt < TokenizerCalibrationMinPrompt {
			continue
		}
		if gap := at.Sub(obs.ObservedAt); gap < 0 || gap > TokenizerCalibrationMaxGap {
			continue
		}
		if next.Ratios == nil {
			next.Ratios = map[TokenizerPair]TokenizerRatioMeasurement{}
		}
		next.Ratios[NewTokenizerPair(other, family)] = TokenizerRatioMeasurement{Ratio: float64(prompt) / float64(obs.Prompt), MeasuredAt: at}
		next.Ratios[NewTokenizerPair(family, other)] = TokenizerRatioMeasurement{Ratio: float64(obs.Prompt) / float64(prompt), MeasuredAt: at}
	}
	return next
}
```

**`internal/router/sessionpin/tokenizer_calibration.go` (Lines 89–111)**
```go
func (c TokenizerCalibration) ProjectedPrompt(family TokenizerFamily, estimate int) (int, bool) {
	if family == "" || estimate <= 0 {
		return 0, false
	}
	var from TokenizerFamily
	var latest TokenizerObservation
	for f, obs := range c.Observations {
		if obs.Estimate <= 0 || obs.Prompt <= 0 || (from != "" && !obs.ObservedAt.After(latest.ObservedAt)) {
			continue
		}
		from, latest = f, obs
	}
	if from == "" {
		return 0, false
	}
	ratio, ok := c.Ratio(from, family)
	if !ok {
		ratio, ok = windowFloorRatios[NewTokenizerPair(from, family)]
	}
	if !ok {
		return 0, false
	}
	return int(float64(estimate) * float64(latest.Prompt) / float64(latest.Estimate) * ratio), true
```

## Trade-Offs

* Ratios unmeasured until two large prompts land close in time
* Floor ratios may reject prompts that would fit

## When to Apply

* Switching a pinned session between tokenizers
* Projecting prompt size against a target window

## Anti-Triggers (Do NOT Apply When)

* Single-provider systems sharing one tokenizer
* Short prompts where ratio noise exceeds the margin
