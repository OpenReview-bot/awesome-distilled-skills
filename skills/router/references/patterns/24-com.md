# Decoder identity

- **Category**: `api_boundary`
- **Maturity**: `production_proven`
- **Evidence**: `seen_explicit`
- **Evidence Class**: `test` (behavioral contract asserted by edge-case tests)
- **Novelty Audit**: `3/5` (Transferability: `4/5`)
- **Note**: Partial Baseline Overlap (3/5) — retained under min-novelty=3; verify value against your target model

## Problem
Non-Go producers may reorder JSON keys or add whitespace, but unknown fields or future schemas would change serving semantics.

## Default Approach (And Why It Breaks)
Compare bytes exactly or ignore unknown fields; one breaks valid producers, the other admits drift.

## Repository Pattern
DecodeServingManifest accepts canonical, sorted-key drifted, and whitespace-prefixed bytes decoding to the same manifest. It rejects unknown fields, future schema_version, trailing values, and nil profiles.

## Verified Source Evidence
**`internal/policyregistry/serving_test.go` (Lines 57–67)**
```go
// driftedPayload re-encodes canonical manifest bytes the way the drifted registry objects
// were written: a non-Go producer emitted semantically identical JSON with sorted object
// keys instead of Go struct order, plus a trailing newline.
func driftedPayload(t *testing.T, canonical []byte) []byte {
	t.Helper()
	var decoded map[string]any
	require.NoError(t, json.Unmarshal(canonical, &decoded))
	payload, err := json.Marshal(decoded)
	require.NoError(t, err)
	return append(payload, '\n')
}
```

**`internal/policyregistry/serving_test.go` (Lines 199–209)**
```go
func TestServingDecoderRejectsUnknownFieldsSchemaAndTrailingValues(t *testing.T) {
	set := fixtureSet("one")
	payload, err := policyregistry.CanonicalBytes(set)
	require.NoError(t, err)
	for _, invalid := range [][]byte{[]byte(strings.Replace(string(payload), `"schema_version":`, `"unknown":true,"schema_version":`, 1)), []byte(strings.Replace(string(payload), string(policyregistry.ServingSelectionSetV1), "future_v2", 1)), append(append([]byte(nil), payload...), []byte(`{}`)...)} {
		_, err := policyregistry.DecodeServingManifest(invalid, testRegistryRoot, policyregistry.ServingSelectionSets)
		require.Error(t, err)
	}
	set.Profiles = nil
	assert.Error(t, set.Validate(testRegistryRoot))
}
```

**`internal/policyregistry/serving_test.go` (Lines 211–231)**
```go
func TestServingDecoderAcceptsAnyValidEncodingButNotSemanticDrift(t *testing.T) {
	set := fixtureSet("drifted")
	canonical := servingPayload(t, set)
	drifted := driftedPayload(t, canonical)
	require.NotEqual(t, canonical, drifted)

	for _, payload := range [][]byte{canonical, drifted, append([]byte("  \n"), canonical...)} {
		manifest, err := policyregistry.DecodeServingManifest(payload, testRegistryRoot, policyregistry.ServingSelectionSets)
		require.NoError(t, err)
		require.Equal(t, &set, manifest)
	}

	invalid := bytes.Replace(drifted, []byte(string(policyregistry.ServingSelectionSetV1)), []byte("future_v2"), 1)
	_, err := policyregistry.DecodeServingManifest(invalid, testRegistryRoot, policyregistry.ServingSelectionSets)
	require.Error(t, err, "encoding freedom does not extend to schema")

	invalid = bytes.Replace(drifted, []byte(`"schema_version":`), []byte(`"unknown":true,"schema_version":`), 1)
	_, err = policyregistry.DecodeServingManifest(invalid, testRegistryRoot, policyregistry.ServingSelectionSets)
	require.Error(t, err)
}

```

## Trade-Offs

* Encoding may vary; schema vocabulary may not.
* Equality is semantic after decode, not bytewise.

## When to Apply

* Digest registries
* Contracts where unknown fields fail closed

## Anti-Triggers (Do NOT Apply When)

* Bytewise contracts
* Forward compatibility requires ignoring unknown fields
