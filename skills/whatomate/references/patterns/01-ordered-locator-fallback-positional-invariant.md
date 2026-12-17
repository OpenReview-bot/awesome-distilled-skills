# Ordered locator fallback ending in positional invariant

- **Category**: `error_resilience`
- **Maturity**: `production_proven`
- **Evidence**: `inferred_from_code`
- **Novelty Audit**: `3/5` (Transferability: `3/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
The same logical row action (Edit/Delete) renders in different shapes across pages: an icon link to a detail page, a dropdown menu item, a text button, or an unlabeled…

## Default Approach (And Why It Breaks)
Write one getByRole('button', { name: 'Edit' }) per action, or sprinkle per-page selector overrides in each spec. The name-based selector finds nothing on icon-button…

## Repository Pattern
TablePage.clickRowAction tries strategies in strict order, each guarded by count() > 0 with an early return: Strategy 0, an Edit link inside the last cell; Strategy 1, a button[aria-haspopup="menu"] dropdown whose menuitem matches the action text; Strategy 2, a button filtered by action text; Strategy 3, a positional fallback…

## Verified Source Evidence
**`frontend/e2e/pages/TablePage.ts` (Lines 55–62)**
```ts
    // Strategy 0: Edit is an icon link to the detail page (button-styled router link)
    if (action.toLowerCase() === 'edit') {
      const editLink = row.locator('td:last-child').getByRole('link', { name: /edit/i })
      if (await editLink.count() > 0) {
        await editLink.first().click()
        return
      }
    }
```

**`frontend/e2e/pages/TablePage.ts` (Lines 83–89)**
```ts
    if (action.toLowerCase() === 'edit') {
      // Edit is typically second-to-last button (before delete), or first if only 2 buttons
      // Common patterns: [edit, delete] or [extra, edit, delete] or [extra1, extra2, edit, delete]
      const editIndex = buttonCount <= 2 ? 0 : buttonCount - 2
      await actionButtons.nth(editIndex).click()
      return
    }
```

## Trade-Offs

* The positional last resort silently clicks the wrong button if the actions column gains a new…
* Each count() probe adds a round trip, so the fallback path is slower than a direct selector

## When to Apply

* One action renders in several markup shapes
* Icon-only controls lack accessible names but sit in a stable column position

## Anti-Triggers (Do NOT Apply When)

* Markup is uniform — one semantic selector suffices
* Column/button order is user-configurable, so the positional invariant does not hold
