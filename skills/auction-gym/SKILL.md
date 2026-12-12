---
name: "auction-gym"
description: "Engineering playbook distilled from auction-gym (python, research_prototype). Use when designing or reviewing testing_verification where The reference driver fixes one ad slot per auction.."
---

# auction-gym Engineering Playbook

- **Source**: [`amazon-science/auction-gym`](https://github.com/amazon-science/auction-gym) @ `d4f65b97` (by [@amazon-science](https://github.com/amazon-science))
- **Maturity**: `research_prototype`
- **Operating Context**: The reference driver fixes one ad slot per auction.; A learner sees a partial context; an oracle can use the full one.; A response label exists only after an impression is won.

## Pattern Decision Table
Load a pattern file from `references/patterns/` ONLY when the trigger condition matches your current task AND no anti-trigger applies. This playbook is additive guidance: if a task falls outside these patterns or triggers an anti-trigger, proceed normally using standard engineering practices.

| Pattern | Category | Load When (Trigger) | Skip When (Anti-Trigger) | Reference |
| :--- | :--- | :--- | :--- | :--- |
| Separate missed value from forecast error on the same opportunity | `testing_verification` | An offline benchmark knows latent rewards for unserved options. | Production logs have no known counterfactual probabilities. | [`01-shadow-value-diagnostics.md`](references/patterns/01-shadow-value-diagnostics.md) |

## Quick Transferable Rules
- **Separate missed value from forecast error on the same opportunity**: After a policy commits, attach best and chosen latent values to every decision, not just exposures. Report selection loss and signed prediction error separately.
