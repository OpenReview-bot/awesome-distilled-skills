# Signed version floor halts work, keeps data

- **Category**: `error_resilience`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
A shipped client release has a security flaw; the vendor must stop vulnerable copies from sensitive work immediately, without destroying user data they hold or bricking copies pointed at self-hosted servers.

## Default Approach (And Why It Breaks)
Reject old clients server-side at request time. In-flight sensitive work continues, a hard block discards unsent local data, and a blanket minimum version disables self-hosted deployments the vendor does not operate.

## Repository Pattern
A signed security-floor feed names the lowest safe release. The guard re-reads it at browser start, install/update, and every six hours. Offline, the last verified floor still holds; a copy that never reached the feed runs. Applicability is scoped: the floor binds only connections to listed cloud origins or to the desktop-local server confirmed by its native host, never a company's own server. Decide-and-act runs serialized through a promise queue so two checks cannot both stop the recording. When the floor newly holds, the live recording is stopped through the normal policy-loss path, its kept events stay in the browser, refused message types get one fixed sentence, and recovery sends the kept recordings after update.

## Verified Source Evidence
**`extension/src/background/security-floor.ts` (Lines 6–11)**
```ts
// The floor holds for OpenBot Desktop's own OpenBot on this computer (the address its native host confirms,
// native-host.ts `desktopAddress`) and for the OpenBot Cloud addresses the floor lists. A company's own OpenBot never
// appears in that list, so a Recorder connected to one ignores the floor. Not connected: there is nothing to hold.
//
// The floor is read at every browser start, at install and update, and every six hours (an alarm, as the keep-alive's
// in connection.ts). Offline, the floor verified last still holds; a Recorder that never reached the feed runs.
```

**`extension/src/background/security-floor.ts` (Lines 120–127)** *(excerpt condensed)*
```ts
  async function decide(floor: SecurityFloor | null): Promise<FloorHold> {
    const release = belowFloor(floor, "recorder", deps.version());
    if (!floor || !release) return null;
    const connection = await currentConnection();
    if (!connection) return null;
    const applies =
      floorApplies(floor, { origin: connection.openbotUrl }) ||
      ((await isDesktops(connection.openbotUrl)) &&
// ... [condensed for token budget]
```

**`extension/src/background/security-floor.ts` (Lines 233–237)**
```ts
      await known;
      if (hold && REFUSED.has(message.type))
        return { ok: false, error: SECURITY_FLOOR_SENTENCE };
      return controller.page(message, sender);
    },
```

## Trade-Offs

* A copy that never reaches the feed keeps running vulnerable code until first contact.
* Halting preserves data but leaves recordings stranded until the user updates.
* Scoped applicability needs a trusted way to recognize vendor-operated origins.

## When to Apply

* A client performs sensitive capture or sends that must stop fleet-wide on a security release.
* Unsent local data must survive the halt and drain after update.
* The same client also serves self-hosted deployments outside vendor authority.

## Anti-Triggers (Do NOT Apply When)

* The server can simply reject old clients with no in-flight local work to protect.
* Local state is disposable, so a plain forced upgrade loses nothing.
* All deployments are vendor-operated, making scoped applicability dead weight.
