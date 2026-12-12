# Expand feature IDs by original column, not by output offset

- **Category**: `memory_performance`
- **Maturity**: `experimental_technique`
- **Evidence**: `seen_explicit`
- **Novelty Audit**: `4/5` (Transferability: `4/5`)

## Problem
In a training dataset, repeated per-item attributes make the full tensor too large. After shuffling or subsetting, models still expect each item's scalar and vector fields in the original schema order, with observation and item axes intact. How should batch construction preserve that contract?

## Default Approach (And Why It Breaks)
Eager joins duplicate vectors. Appending all fetched vectors at the end silently changes model inputs, while editing a growing array shifts the positions of later keys.

## Repository Pattern
Bind each named lookup to a block and original column. Select rows first. Walk mapped columns in ascending order, emitting the untouched gap, then the vector lookup for that column across both leading axes. Advance the input cursor by one, regardless of output width. Append the remaining tail and concatenate on the feature axis. Test a reversed batch with a three-value lookup between two scalar sentinels: each row must grow from three to five fields without moving either sentinel to the wrong item.

## Verified Source Evidence
**`choice_learn/data/choice_dataset.py` (Lines 484–487)** · Commit `9af332f9eea930d8824e67f3cbf7d194b62f7455`
```python
                            if column_name == feature_by_id.name:
                                index_dict = items_features_map.get(i, {})
                                index_dict[k] = feature_by_id
                                items_features_map[i] = index_dict
```

**`choice_learn/data/indexer.py` (Lines 413–425)** · Commit `9af332f9eea930d8824e67f3cbf7d194b62f7455`
```python
                                unstacked_feat.append(
                                    self.choice_dataset.items_features_by_choice_map[tuple_index][
                                        feature_index
                                    ].batch[
                                        items_features_by_choice[tuple_index][:, :, feature_index]
                                    ]
                                )
                                feat_ind_min = feature_index + 1
                            if feat_ind_min != items_features_by_choice[tuple_index].shape[2]:
                                unstacked_feat.append(
                                    items_features_by_choice[tuple_index][:, :, feat_ind_min:]
                                )
                            mapped_features.append(np.concatenate(unstacked_feat, axis=2))
```

**`tests/integration_tests/data/test_dataset_indexer.py` (Lines 156–160)** · Commit `9af332f9eea930d8824e67f3cbf7d194b62f7455`
```python
        dataset.batch[[1, 0]][1]
        == np.array(
            [
                [[2.0, 4.4, 3.3, 5.5, 101.0], [3.0, 2.2, 1.1, 6.6, 102.0]],
                [[0.0, 2.2, 1.1, 6.6, 99.0], [1.0, 2.2, 1.1, 6.6, 100.0]],
```

## Trade-Offs

* Storage savings cost a gather and concatenation per batch.
* Missing IDs can surface late; preflight distinct keys before long runs.

## When to Apply

* Shuffled item batches mix repeated vectors and scalar columns.

## Anti-Triggers (Do NOT Apply When)

* Consumers accept raw IDs and own the embedding lookup.
* A key denotes different vectors over time without versioning.
