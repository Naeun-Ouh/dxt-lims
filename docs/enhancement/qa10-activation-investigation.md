# QA-10 — Activation intermittency remains open

Status: **PARTIAL / OPEN**. Review date: 2026-11-29. Reviewed repository head: `a7c28c18e333d852e57a35c05690fe155cdb67d8`; accepted product-code commit: `81a3a2118f4943b9e3e0f42d71288ed84235be41`.

This is a causal-evidence review, not a new passing regression claim. No production code, assertion, schema, clock, UAT record or live permission was changed. No successful test was repeated merely to attach QA-10 to its result.

## Observed failure and retained evidence

The original intermediate PGlite integration run failed with SQLSTATE `23514`, constraint `configuration_activation_check1`. The original exception did not retain the failing row or the two timestamps needed to establish the cause. The retained report is [runtime integration validation](../dxt-runtime-integration-validation.md), with structured diagnostic evidence in [PR26 release-candidate evidence](../dxt-pr26-release-candidate-evidence.json), field `activationDiagnostic`.

The report names `tmp/pilot-followup-tests-prior-failure.log`. That ignored file is not present at that path in this checkout or the root project checkout during this review. The committed evidence preserves the failure classification and later diagnostic results; it does **not** supply the original missing timestamps. Do not infer an original clock rollback from a later control experiment.

Existing diagnostic evidence, accepted within its original scope:

- Five fixed diagnostic iterations passed, with 12 activation write events per iteration and 130 timestamp observations recorded overall.
- A separate isolated PGlite negative control moved only its Node process's `Date.now` back one hour. Closing an activation then reproduced the same named constraint and SQLSTATE. The failed UPDATE preserved `active_to = null`.
- The controlled example contains `active_from = 2026-11-26 18:23:25.282+09` and attempted `active_to = 2026-11-26 17:23:25.284+09`.
- The accepted final PR27 regression also passed. A green suite does not identify or repair an intermittent cause.

## Current implementation inspection

| Boundary | Evidence | Finding |
| --- | --- | --- |
| Interval invariant | `src/infrastructure/postgres/migrations/001_production_adapter_slice_1.sql` | `active_from` defaults to `clock_timestamp()`; CHECK permits an open interval or `active_to >= active_from`. This invariant must remain. |
| Activation command | `src/infrastructure/postgres/configuration-activation.ts` | A transaction locks the stable package lineage with `FOR UPDATE`, validates the released exact version, hydrates references, finds the current activation, returns the existing ID for a same-version request, then closes/inserts when changing versions. Closing uses `clock_timestamp()`. |
| Race coverage | `tests/postgres-activation-contract.ts` | Two same-lineage concurrent requests must leave exactly one current activation; scopes and other packages coexist; historical closed rows remain. The assertions are unchanged. |
| Rollback coverage | `tests/postgres-configuration-study-contract.ts` | An injected activation INSERT failure must leave the authoring snapshot and current activation unchanged. This is deliberate fault injection, distinct from the intermittent interval failure. |
| PGlite wrapper | `src/infrastructure/postgres/pglite-test-database.ts` | Uses PGlite transactions. The diagnostic clock control applies to its host process only. This does not establish native PostgreSQL clock behavior during the original failure. |
| Diagnostics | `scripts/diagnose-configuration-activation.ts`, `scripts/diagnose-activation-clock-rollback.ts` | Capture transaction IDs, wall/monotonic times and activation intervals in new in-memory databases. They do not use configured UAT connections. |

The lineage lock addresses writer serialization; it does not guarantee a monotonically advancing wall clock. A backwards clock is therefore a **demonstrated sufficient mechanism**, but remains only a **hypothesis for the original incident**. No evidence currently establishes a native concurrency bug, an incorrect interval constraint, or a confirmed product defect requiring a code fix.

## Closure condition and next recurrence procedure

1. Keep QA-10 open until an instrumented occurrence or deterministic reproduction of the actual failing path identifies its cause. Do not retry a failing job until green and discard the first failure.
2. On a fresh disposable AGENT database, retain the first failure together with exact commit, Node/PGlite/PostgreSQL versions, OS, timezone, contract name and SQLSTATE/constraint/detail. Record wall and monotonic time around the command, `active_from`, attempted `active_to`, transaction timestamp, transaction ID and all writers for that lineage/scope.
3. Existing bounded command: `node scripts/run-activation-diagnostics.mjs`. It performs five fixed iterations plus the negative control, exits nonzero if an ordinary iteration fails, and writes `tmp/activation-diagnostic.json` and `tmp/activation-clock-control.json`. Archive these files with the failing job rather than relying on ignored local files.
4. If this command is instrumented further, record SQLSTATE/constraint explicitly and add the precise observed failing contract. Do not introduce retries, clamp timestamps, remove locks, weaken CHECKs or change scientific history to make the job pass.
5. Compare against native PostgreSQL on a separate disposable cluster only when recurrence evidence indicates whether the issue is runtime-specific. An injected clock failure alone cannot close the original incident.

QA-10 is a release validation risk, not a reason to modify or reset the prepared Human UAT environment. Its normal Run/Sample scenarios do not activate configuration packages. Human acceptance remains separate.
