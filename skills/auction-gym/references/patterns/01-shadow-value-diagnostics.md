# Separate missed value from forecast error on the same opportunity

- **Category**: `testing_verification`
- **Maturity**: `experimental_technique`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `4/5` (Transferability: `3/5`)

## Problem
A bidding simulator reports weaker returns after both ranking and click prediction changed. Only winners generate clicks and most auctions are lost. How can an evaluator tell which change hurt, without letting a learner see unavailable information?

## Default Approach (And Why It Breaks)
Compare clicks on won auctions. The two policies may win different inventory, and a loss supplies no response label. Good forecasts on a poor choice can look like a bad model.

## Repository Pattern
Once the non-oracle agent commits, the simulator scores the full catalogue using hidden context. Log the best expected value and the chosen item's true click probability on that opportunity, even for losses. Across all participations compare best minus chosen true value (allocation gap) separately from predicted minus true value of that same choice (signed estimation gap). Check: if the best value is 8, chosen truth 5 and prediction 4, the gaps are +3 and -1 even when the bid loses. Keep truth out of learner inputs. These gaps diagnose choices or forecasts; they do not identify causes of realized return. Signed errors can cancel across opportunities.

## Verified Source Evidence
**`src/Auction.py` (Lines 49–53)** · Commit `d4f65b974c71cb25306a055c018b71e4289a7744`
```python
                bid, item = agent.bid(obs_context)
            bids.append(bid)
            # Compute the true CTRs for items in this agent's catalogue
            true_CTR = sigmoid(true_context @ self.agent2items[agent.name].T)
            agent.logs[-1].set_true_CTR(np.max(true_CTR * self.agents2item_values[agent.name]), true_CTR[item])
```

**`src/Agent.py` (Lines 98–98)** · Commit `d4f65b974c71cb25306a055c018b71e4289a7744`
```python
        return np.sum(list(opp.best_expected_value - opp.true_CTR * opp.value for opp in self.logs))
```

**`src/Agent.py` (Lines 102–102)** · Commit `d4f65b974c71cb25306a055c018b71e4289a7744`
```python
        return np.sum(list(opp.estimated_CTR * opp.value - opp.true_CTR * opp.value for opp in self.logs))
```

## Trade-Offs

* Scoring every option requires simulator truth and catalogue-wide work.
* Signed errors can cancel; these diagnostics do not add up to realized profit loss.

## When to Apply

* An offline benchmark knows latent rewards for unserved options.

## Anti-Triggers (Do NOT Apply When)

* Production logs have no known counterfactual probabilities.
* Candidates are evaluated on different opportunity mixes without matching or normalization.
* The decision requires attributing actual profit changes to specific components; use paired interventions for that.
