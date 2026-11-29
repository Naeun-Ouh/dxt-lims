# QA-09 — Large Run creation projection performance

## Confirmed defect

An authorized AGENT copy of a persisted 1,200-Operation × 25-Subject Run remained CPU-bound for more than four minutes after reading its source data. The request held the existing authorization transaction lock and delayed an unrelated AGENT Decision save. The facilitator canceled that exact copy process; its transaction rolled back and the unrelated save completed. No Human UAT request or record was modified.

Pure computation profiling then isolated the cause without repeating that slow database operation:

- `conditionInterpretationChanges` called `effectiveAssignments` over the entire Run twice for every Operation/Subject pair.
- `executionReadiness` called the same whole-Run resolver for every applicable definition/Operation/Subject tuple.
- For the read-only AGENT fixture (8,400 assignments), both loops multiplied a Run-wide operation by the number of Operations.

## Bounded fix

- `src/application/condition-resolution.ts`: cache effective assignment maps lazily per Subject for one comparison; index source conditions once by Operation. The existing traversal/order and equality rules remain unchanged.
- `src/application/execution-readiness.ts`: index raw assignments per Operation; lazily resolve once per Subject and index those effective values by Operation for the current readiness call.
- No global cache, stale cross-request state, authorization-lock change, resolver change, persistence/schema change, or new scientific semantics.
- `createNextRunPreview` was profiled but left unchanged: its ~0.91-second clone cost at full scale did not justify unrelated refactoring in this fix.

## Measured evidence

Exact pinned registry and measurement catalog were read alongside the AGENT snapshot from DB `127.0.0.1:55438`. All timings below are pure in-memory Node execution, not browser/API latency.

| Operations × Subjects | Before copy / interpretation / readiness | After copy / interpretation / readiness |
|---|---:|---:|
| 30 × 25 | 8.62 / 219.30 / 384.15 ms | Not repeated |
| 60 × 25 | 7.98 / 509.06 / 1,619.34 ms | 7.69 / 17.35 / 27.89 ms |
| 1,200 × 25 | Slow database request canceled; not rerun as pure baseline | 910.43 / 509.52 / 807.75 ms |

Both the bounded baseline and fixed projections returned READY, no interpretation changes and identical warning counts for unchanged source data. Full scale has 1,200 explicit Unassigned warnings, which remain warnings; none was removed for speed.

Machine-readable timings: `docs/enhancement/evidence/qa-closure/large-projection-performance.json`.

## Regression evidence

`tests/large-run-projection.test.ts` is registered in `tests/run.mjs` and passed **2/2**:

1. 1,200 Operations × 25 Subjects: changing one Group value/role produces exactly eleven affected Subjects, preserves one explicit zero override and excludes Skip. Source remains byte-for-byte equal. Instrumented whole-Run assignment access is bounded by Subject count rather than Operation×Subject count.
2. Readiness resolves once per Subject at full scale, remains READY without Measurement, and still rejects a nonnumeric explicit override. Cache state cannot leak between invocations.

Existing copy review tests **2/2 PASS** and execution-readiness tests **4/4 PASS** also passed. Focused changed-file lint passed. Integrated browser/API timing and final commit are recorded separately in the canonical QA register; this document does not substitute pure computation for actual browser acceptance.


## Second confirmed bottleneck: new-Run allocation cleanup

After the projection fix, the AGENT 30,000-link copy progressed to the final `syncOperationDesign` cleanup DELETE but remained active for minutes. This was separately canceled and rolled back; it is not a successful copy or Human acceptance.

Read-only `EXPLAIN` (without executing DELETE) on AGENT DB 55438 proved the planner distinction: an existing Run uses a Hash Anti Join, whereas a new/unseen Run ID is estimated at one row and uses a Nested Loop Anti Join. The correlated JSON extraction is then scanned repeatedly across the actual 30,000 links. A disposable native PostgreSQL reproduction with the same no-run-index shape reproduced this plan. Merely materializing typed pairs still allowed the slow nested loop, so that insufficient candidate was not shipped.

The bounded fix changes only the final cleanup query in `src/infrastructure/postgres/operation-design.ts` to a materialized typed pair set and uncorrelated tuple `NOT IN`, which PostgreSQL hashes once. The preceding bulk INSERT and existing NOT NULL UUID constraints guarantee both pair members are non-null; accepted-payload membership and deletion semantics are unchanged. No index, migration, authorization, transaction boundary, allocation state, Group reference or scientific value was changed.

Disposable PostgreSQL 18 measurements:

| Desired pairs | Original correlated query | Fixed hashed membership |
|---|---:|---:|
| 1,000 | 287.76 ms; Nested Loop Anti Join | 3.71 ms |
| 30,000 | EXPLAIN confirms Nested Loop; full execution not repeated | 46.77 ms |

Native regression calls the actual `syncOperationDesign` function against fresh disposable tables and verifies 30,000 inserts, exact removal of three excluded pairs, an empty desired set, and byte-identical preservation of a separate historical Run's 30,000 SKIP links. The full-scale executed plan verifies hashed membership; desired recordset extraction executes once. **1/1 PASS**, total native test ~3.13 seconds; measured cleanup ~42.54 ms in that run. Existing native Group/FK contracts are still required in the integrated regression; this focused test isolates the planner failure rather than replacing those contracts.

Run independently with `DXT_POSTGRES_BIN=<PostgreSQL 18 bin> node tmp/enhancement-focused.mjs tests/operation-matrix-native.test.ts`. Query plans/timings: `docs/enhancement/evidence/qa-closure/operation-matrix-sql-performance.json`. Full browser copy/readback is a separate integration check at the final product commit.
