# QA-03 — Parameter semantic identity and condition resolution

Status: **PASS for the current authoritative Run contract**, after one bounded readiness fix. This does not claim support for two distinct same-label definitions inside one persisted Operation.

## Contract and root cause

Base inspected: `a7c28c18e333d852e57a35c05690fe155cdb67d8` (validated product code `81a3a2118f4943b9e3e0f42d71288ed84235be41`). Final integrated commit is recorded in the canonical QA register.

- `src/domain/reference/configuration.ts:314` resolves applicability by `definitionRevisionId`, and `validateConfigurationPackageVersion` checks exact references/conflicting rules for the **same** definition. Different definitions may legitimately have identical display labels in configuration.
- `src/features/run-registration/operation-design.ts:73` resolves GROUPS_V2 assignments by `processStepId + kind + label`. This is not a claim that labels are globally unique.
- The authoritative Run writer already **prohibits distinct applicability rules with the same `processStepId + kind + label` in one versioned Run**, via `displayedDefinitions` in `src/infrastructure/postgres/postgres-repositories.ts:328–347`. Both Create and Plan Save use that transactional writer. Exact reference matching and name validation precede this check.
- Configuration therefore permits a pair of definitions, while the present Run representation rejects using both under the same name in one Operation. Same label across different Operations is not rejected by that key.

Confirmed defect: an exact, valid configuration fixture with distinct `condition-energy-v1` / `condition-focus-v1` identities and equal display labels produced **READY Preview**, but final Create rejected it. No collision was persisted. It was a false-ready confirmation, not proven corruption of historical Actual/Delta/Analysis.

## Reproduction and fix

`tests/postgres-parameter-identity-contract.ts` seeds a new disposable configuration fixture **before first persistence**. It changes the fixture descriptor label only; IDs, exact references, scopes and rules remain distinct. It does not edit an existing immutable configuration or any UAT records.

The baseline test proved:

1. Authoritative configuration validation accepts the distinct same-label definitions.
2. Blank GROUPS_V2 Draft contains both exact applicability IDs and different values/roles.
3. Preview incorrectly returns READY.
4. Create rejects with `Conditions with the same name cannot be resolved unambiguously.`
5. All Run rows, assignment rows, Study sequence/version and idempotency receipts match their pre-Create state.
6. A single definition remains valid and can be created.
7. Adding the second definition through Plan Save also rejects atomically; the original planning record remains exactly equal.

The only product change is `src/application/execution-readiness.ts`: check raw assignments against exact resolved definitions **before label-based effective projection**, using the same existing ambiguity rule as persistence. Preview now returns NOT_READY with an existing localized, actionable explanation. Create revalidates and persists nothing; Plan writer protection remains unchanged.

No resolver rewrite, schema, permission expansion, default fabrication, or historical interpretation change was made.

## Researcher message

Existing `bootstrapActionError` mapping and locale dictionaries already provide:

- EN: “More than one condition has the same name in this Operation. Ask the configuration administrator to resolve the ambiguity.”
- KO: “이 공정에 이름이 같은 조건이 여러 개 있습니다. 기준정보 관리자에게 조건 구분을 요청해 주세요.”

The readiness fix reuses this key. The normal creation UI translates readiness reasons; the Plan error mapping is asserted by the regression. No repository/API/database terminology is shown for this error. No claim of actual browser interaction is made by these contract tests.

## Evidence

All commands ran in the phase1-enhancement worktree. New databases were created and destroyed by the harness; Human UAT `55076` and its data were untouched.

| Check | Result |
|---|---|
| Baseline focused PGlite reproduction before product patch | 1/1 PASS: asserted READY then atomic writer rejection |
| Focused PGlite contract after patch | 1/1 PASS: NOT_READY, nonpersistent Preview/Create and atomic Plan rejection |
| Native PostgreSQL 18 contract (`tests/parameter-identity-native.test.ts`) | 1/1 PASS, same assertions in a new native cluster |
| Existing execution-readiness tests | 4/4 PASS |
| Changed-file lint | PASS |

Commands:

```sh
node tmp/enhancement-focused.mjs tests/postgres-adapter.test.tsx QA03
DXT_POSTGRES_BIN=/Volumes/Postgres-2.9.7-18/Postgres.app/Contents/Versions/18/bin node tmp/enhancement-focused.mjs tests/parameter-identity-native.test.ts
node tmp/enhancement-focused.mjs tests/execution-readiness.test.ts
node node_modules/oxlint/bin/oxlint src/application/execution-readiness.ts tests/postgres-parameter-identity-contract.ts tests/parameter-identity-native.test.ts tests/postgres-adapter.test.tsx
```

The PGlite contract is registered in the existing full regression runner through `tests/postgres-adapter.test.tsx`. Native evidence is an independent focused harness; it is not counted as additional Human acceptance.

## Scope limits / remaining risk

- Same-label distinct definitions are **not supported together in a persisted Operation** by the existing contract. They must remain blocked until a separately reviewed semantic-identity transition is requested. Replacing label keys ad hoc would risk changing historical interpretation across Plan, Actual, Delta and Analysis.
- Existing legacy Run interpretation is untouched; the patch only checks versioned plans (`SUBJECT_FIRST_V1` / `GROUPS_V2`). No retrospective remapping or repair of historical data was attempted.
- Independent same-label values through Actual/Delta/Analysis are not claimed: this scenario is prohibited before durable Run creation, as demonstrated by the current authoritative validation branch requested in QA-03.
