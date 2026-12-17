# Register waitForResponse before goto, not networkidle

- **Category**: `testing_verification`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Evidence Class**: `test` (behavioral contract asserted by edge-case tests)
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
In a lazy-loaded SPA view, assertions on counters or button-enabled state race against an initially empty store because the data GET can…

## Default Approach (And Why It Breaks)
Call page.goto() then waitForLoadState('networkidle') and assert immediately. Networkidle only proves no requests were in flight at that…

## Repository Pattern
gotoTransfersAndWaitLoad creates page.waitForResponse(predicate on URL containing /api/chatbot/transfers, GET method, and r.ok(), 15s timeout) BEFORE calling page.goto('/chatbot/transfers'), then awaits that promise after navigation.…

## Verified Source Evidence
**`frontend/e2e/tests/chatbot/queue-pickup.spec.ts` (Lines 35–38)**
```ts
// Navigates to /chatbot/transfers and waits for the transfers list GET to
// resolve before returning. Plain `waitForLoadState('networkidle')` is
// unreliable here — Vue's lazy-loaded view can fire the GET after the
// network appears idle, so the queue-counter / button-enabled assertions
```

## Trade-Offs

* Couples the test to an internal API URL and method, so endpoint renames break the…
* A 15s response timeout can mask a genuinely slow backend by making the failure look…

## When to Apply

* Lazy-loaded SPA routes where the view fires its data fetch after initial…
* Assertions depend on server-populated state such as counters, enabled…

## Anti-Triggers (Do NOT Apply When)

* The page state is rendered server-side or synchronously from the initial document,…
* The relevant data arrives over a websocket or polling loop with no single discrete…
