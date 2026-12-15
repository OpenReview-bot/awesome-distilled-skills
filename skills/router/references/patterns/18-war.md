# Warmup gate

- **Category**: `testing_verification`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
A fresh inference engine may serve first requests slowly or with invalid outputs before kernels and batches warm.

## Default Approach (And Why It Breaks)
Start serving as soon as the model loads; first callers pay warmup cost and discover output defects.

## Repository Pattern
warm_up runs fixed texts alone, then together via gather, twice. Only the second pass is checked: every output must fullmatch the contract regex or startup raises. serve() awaits warm_up before running uvicorn.

## Verified Source Evidence
**`sidecars/task-domain/app.py` (Lines 43–54)**
```python
async def warm_up(predictor: Predictor, texts: Sequence[str]) -> None:
    """Runs each input alone, then all together, twice; only the second, verified pass gates serving."""
    encoded: list[list[int]] = [predictor.encode(text) for text in texts]

    async def run_pass() -> list[str]:
        alone: list[str] = [await predictor.classify(tokens) for tokens in encoded]
        return alone + list(await asyncio.gather(*(predictor.classify(tokens) for tokens in encoded)))

    await run_pass()
    for index, output in enumerate(await run_pass()):
        if not OUTPUT.fullmatch(output):
            raise RuntimeError(f"task classifier warmup produced invalid output for warmup input {index}")
```

**`sidecars/task-domain/server.py` (Lines 62–66)**
```python
async def serve(predictor: QwenPredictor, release_sha256: str, bearer: str) -> None:
    app = create_app(predictor, release_sha256, bearer)
    await warm_up(predictor, WARMUP_TEXTS)
    server = uvicorn.Server(uvicorn.Config(app, host="0.0.0.0", port=int(os.environ.get("PORT", "8095")), access_log=False))
    await server.serve()
```

## Trade-Offs

* Startup takes two warmup passes before readiness.
* Warmup texts must cover solo and batched paths.

## When to Apply

* Cold GPU starts
* Strict output contracts that can be checked at boot

## Anti-Triggers (Do NOT Apply When)

* Unstable outputs
* Cold-start latency matters more than first-request correctness
