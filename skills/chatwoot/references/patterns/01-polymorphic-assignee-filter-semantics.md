# Filter semantics for polymorphic assignees: presence vs identity

- **Category**: `api_boundary`
- **Maturity**: `production_proven`
- **Evidence**: `inferred_from_code`
- **Evidence Class**: `test` (behavioral contract asserted by edge-case tests)
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
Conversations can be assigned to a human agent, an AgentBot, or a Captain assistant, all sharing the assignee id space. Saved filters like 'assignee is John' or 'assignee is present' must not conflate a bot whose numeric id equals a human's id with that human.

## Default Approach (And Why It Breaks)
Compare only assignee.id against the filter value. A bot-owned conversation with id 1 then matches 'assignee = John Doe (id 1)', and not_equal_to logic leaks bot conversations into human workload views.

## Repository Pattern
matchesFilters treats presence and identity separately: is_present matches any assignee including AgentBot-owned ones, but equal_to and not_equal_to against a human id both return false for AgentBot/Captain-owned conversations — the type check gates identity comparisons entirely, so bots match neither 'is John' nor 'is not John'. Null assignee matches not_equal_to but not equal_to.

## Verified Source Evidence
**`app/javascript/dashboard/store/modules/conversations/helpers/specs/filterHelpers.spec.js` (Lines 228–242)**
```js
    ['AgentBot', 'Captain::Assistant'].forEach(assigneeType => {
      it(`should not match a ${assigneeType}-owned conversation to a human assignee id`, () => {
        const conversation = {
          meta: { assignee: { id: 1 }, assignee_type: assigneeType },
        };
        const filters = [
          {
            attribute_key: 'assignee_id',
            filter_operator: 'equal_to',
            values: { id: 1, name: 'John Doe' },
            query_operator: 'and',
          },
        ];
        expect(matchesFilters(conversation, filters)).toBe(false);
      });
```

## Trade-Offs

* Three-valued outcomes are subtler than boolean id comparison
* Every new assignee type must be classified as identity-comparable or not

## When to Apply

* Filters over polymorphic owners (user vs bot vs service) sharing an id space

## Anti-Triggers (Do NOT Apply When)

* All assignees are one type with globally unique ids
* Filters never compare identity, only presence
