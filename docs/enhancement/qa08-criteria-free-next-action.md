# QA-08 — Criteria-free continuation catalog correction

Confirmed defect against `a7c28c18e333d852e57a35c05690fe155cdb67d8`: a Run in a Study with **no Criteria revisions at all** received an empty Next Action catalog, even when its exact configuration package pinned valid Next Action definitions. The UI therefore could not offer the configured continuation. Previous Run-only judgment tests used a Study with provisioned but unadopted Criteria, so they did not exercise this fresh-Study boundary.

## Reproduction and bounded fix

`runDecisionCatalog` in `src/infrastructure/postgres/postgres-reasoning-repositories.ts` read choices only from `reasoning_criteria_revision`. With zero matching revisions, its merged choices stayed empty. The new native contract runs before `provisionReasoningContexts`, asserts that the entire Criteria revision table is empty, and loads a Photo Run with configured action pins. Against the original repository module loaded from the baseline git object into a temporary test bundle, the assertion for `DESIGN_NEXT_EXPERIMENT` fails. This is recorded as an expected RED regression, not as a passing result.

The fix reuses the exact configuration projection already used by Run Criteria authoring:

- `run-criteria.ts` exposes its existing pinned/reference-scoped catalog projection as `readExactConfigurationCatalog`; optional Measurement catalog enrichment remains inside the original Criteria helper.
- Only when no historical Study/package Criteria catalog exists does `runDecisionCatalog` resolve the exact Run package using the trusted Principal and return its pinned Next Action types.
- Historical Criteria catalogs and criteria-backed interpretation remain unchanged. No automatic Target/context, new domain data, fallback fixture action, scope grant or authorization bypass is added.
- A package with no configured Next Action pins remains empty. The stock Material fixture is such a package; it must not gain a fabricated default action.

## Validation

[Machine-readable red/green logs and exact source hashes](evidence/qa08-criteria-free-next-action.json) record one focused native PostgreSQL harness: baseline **0/1 PASS (expected regression failure)**, fixed **1/1 PASS**, no skips. The native harness includes the added criteria-free contract and the existing Run judgment contract.

The new contract proves configured Photo choices without any Study/Run Criteria, explicit Decision + Next Action persistence/readback, Next Run creation/reload, unchanged original Run snapshot, and zero Criteria revisions after continuation. Revoked `AUTHOR_NEXT_ACTION` and an unknown/unpinned action are rejected. The unconfigured Material package remains empty. Existing Wafer/Specimen judgment provenance, optional criteria, CAS/idempotency, simultaneous update and denied-permission assertions still pass.

Both native executions used newly created disposable clusters. Existing Human UAT data, server and permissions were not touched. Browser integration evidence is recorded separately by the integration owner; this automated result is not Human acceptance.

## Actual browser continuation and readback

The integration agent completed the criteria-free Specimen journey on AGENT writer `http://127.0.0.1:55696`: Run 3 Evaluation → explicit synthetic Decision and configured Next Action → saved proposal → Next Run 4. A separate read-only authorized API follow-up verified the saved Decision text (`AGENT QA-08 synthetic continuation verification`) and Next Action (`agent-integration-specimen-next-action-design-next`), destination provenance pointing to Run 3, identical Subjects, Operation order, Group IDs, allocations, exact condition identities/values/roles and configuration pins. Both source and destination return **zero Criteria revisions** and null interpretation; no automatic Target or Criteria was created. Assignment provenance correctly becomes `PREVIOUS_RUN`; condition values do not change. SKIP and UNASSIGNED remain distinct.

[Exact readback evidence](evidence/qa08-browser-continuation-readback.json) includes routes and assertions. Destination: `/series/agent-integration-specimen/runs/4/engineering-grid?view=plan`. Later Run 5 is a separate QA-02 copy scenario, not this continuation. These are agent browser observations, not Human acceptance.
