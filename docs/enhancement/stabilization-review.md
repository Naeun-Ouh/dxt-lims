# PR #27 stabilization review

2026-11-29. Review baseline `f97d9807459f54a2c0e9438f69ca5d1990c807d8` on `codex/phase1-enhancement`, targeting `codex/runtime-integration` at `90d7f94d3ea8fe4e2711265dfe62da1345a7516e`. This report records agent findings and bounded corrections, not Human acceptance. Final integration evidence and head are recorded separately by the integration owner.

## Confirmed defects and corrections

### Group Draft frozen columns

`RunDraftGroupGrid` has eight reference columns: focus, order, Operation, type, area, equipment, module, actions. The inherited frozen-column CSS in `app/dxt-grid.css` was written for a different seven-column matrix. In particular, its third body-column selector matched `td`, whereas the new Operation cell is `th`; its generic descendant selectors also matched the expanded colspan cell and nested allocation/condition tables. The widths were implicit but sticky offsets fixed. Horizontal scrolling could therefore detach Operation labels from frozen headers and overlay nested editing cells.

The bounded correction gives the Group Draft its own class and an explicit column layout (750 px total reference widths, 120 px per Subject). Direct-child selectors freeze only its eight header/reference cells with matching offsets. Legacy matrices retain their old rules, and nested editing tables remain ordinary scroll content. No Group numbering, allocation, scientific value, permission or persistence behavior changed. This is a structural scrolling defect correction, not a redesign.

Existing `tests/group-authoring-ui.test.tsx`: **11 PASS** after the correction, including 1,000 Operations × 25 Subjects rendering only 50 initially collapsed rows. That test is SSR evidence, not browser latency or Human usability acceptance. Root integration owns the requested actual 1440 px horizontal-scroll/expanded-row/keyboard check and screenshot.

### Official migration runner omits enhancement migrations

`scripts/migrate-production-slice-1.mjs`, used by `npm run db:migrate`, stopped at migration 018 while the enhancement runtime requires 019–022. Native/browser seed harnesses read all SQL files and therefore did not exercise this omission. A new developer using the official runner would receive an incomplete schema.

The correction appends the already approved migration names 019–022 to the explicit registry. SQL contents are unchanged. The existing `DXT_SCHEMA_STAGE=disposable-development` safeguard, advisory transaction lock, receipt checksums and transactional rollback remain. No migration was applied to any existing UAT or production environment.

New `tests/migration-runner-native.test.ts`: **1 PASS**, fresh disposable PostgreSQL 18.7 cluster, 2.03 seconds test duration. It invokes the actual migration executable and verifies:

- missing disposable-stage marker rejects and rolls back the fresh transaction, including the migration receipt table;
- all 22 checked-in migrations are applied, with exact file hashes recorded;
- replay leaves the original receipts unchanged;
- a deliberately corrupted test-only receipt causes checksum rejection.

Reproduce from the enhancement worktree using the existing focused bundler, with `DXT_POSTGRES_BIN` pointing to a PostgreSQL 18 installation:

```sh
node tmp/enhancement-focused.mjs tests/migration-runner-native.test.ts
```

The test starts and removes only its newly created temporary cluster. The bundler is an ignored local helper; the test source itself is tracked. Include this native test in the final integration rerun rather than assuming the old aggregate native entry executes it.

### Explicit Source CLEAR mislabeled as access denial

Root integration reproduced a Source CLEAR selection showing an access-denied message. In `src/features/samples/selection-detail.tsx`, both the initial failure sentinel and an explicit cleared `revisionId` were `null`; equality therefore entered the failure branch before the unlinked branch. The correction only compares failure IDs for a nonempty Revision ID and clears stale failure state after successful reads. Explicit denied bindings still render denied, including when their revision is masked. No binding value, source inheritance or authorization logic changed.

`tests/sample-revision-clone.test.tsx`: **4 PASS**, including added KO/EN SSR coverage for null/undefined/empty unlinked selections, explicit denial and nonempty loading state. This proves initial render classification; retry/network behavior and the real CLEAR browser sequence remain integration browser checks, not falsely claimed by SSR.

## Five review perspectives

| Perspective | Evidence and outcome |
| --- | --- |
| IT consultant | Separate a conflict-free PR, automated evidence, Human acceptance and operational release. The current trusted-principal pilot can support bounded Human UAT; it is not public deployment authentication. Original numbered QA-02–QA-13 definitions were not found in tracked documents, Phase 0 files, the supplied approved directive, or the PR27 comment feed. Do not invent a numbered sign-off; use named requirements/A01–A35 until a canonical mapping is available. |
| Solution architect | Existing Group identity/allocation, scoped conditions, immutable Sample Revision references and explicit scientific grants remain the authority. Correct the official migration registration gap; do not change schema design or historical UAT data. |
| Screen designer | Confirmed frozen-column selector/width mismatch corrected. No unrelated cosmetics changed. Actual browser screenshot review is an integration gate, not inferred from SSR markup. |
| UI/UX specialist | Focus/search/collapse remain view state. Large Draft rendering remains paged at 50 Operations; Group details are expanded on demand. Root browser verification must cover horizontal navigation, nested edit visibility, focus restoration, and 25 Subject columns. No Human usability result is fabricated. |
| Senior developer | Runner contract exercises real PostgreSQL, actual command and replay/rollback behavior. Existing 11 Group authoring tests remain green. Final full regression and native contracts must be rerun on the final integrated source, after other agents' changes. |

## GitHub / CI observation

At baseline head `f97d980...`, the GitHub connector reports PR27 **open, draft, unmerged, mergeable=true**. The base remains PR26's `90d7f94...`. Conflict-free mergeability does not mean acceptance or permission to merge.

- `github_fetch_commit_workflow_runs`: empty workflow list (the connector filters pull-request-triggered runs and the first page).
- `github_get_commit_combined_status`: empty individual status list.
- No `.github/workflows` files exist in the tracked checkout.

Therefore **CI is not established**, and local successful tests must not be reported as passing GitHub CI. No merge/deploy action was performed. The integration owner must refresh these observations for the final pushed head.

## Deployment readiness boundaries

- The official migration runner is now complete for disposable development. Migration 016 and later still require the disposable-stage marker. Production migration rollout remains separately prohibited; this correction does not grant approval.
- `developmentPrincipalId` in `src/infrastructure/postgres/authorization.ts` requires trusted server configuration (`DXT_AUTH_PROVIDER=server-development` and `DXT_DEV_PRINCIPAL`). This is a local pilot identity mechanism, not end-user production SSO/session validation. Do not expose the pilot server publicly.
- `vite.config.ts` imports ignored `.openai/hosting.json`; a fresh checkout needs its deployment-specific configuration before build. Existing local build success is not proof of clean hosted deployment reproducibility.
- `README.md` still describes an early nonpersistent prototype and is not current deployment guidance. Updating broad product documentation is deferred; the enhancement reports and current runtime code are the evidence for this PR.
- SQL019–022 hashes, final build, browser screenshots and Human UAT routes belong to the final integration evidence. No existing UAT data, live grants, PR26 or production service was modified by this review.

## Remaining gates

The corrections above are implemented. Final integrated validation completed after the last CSS correction: **400/400 full regression PASS**, **20/20 native PostgreSQL cases PASS across six harnesses**, TypeScript PASS, 70 changed JS/TS files lint PASS, PostgreSQL-profile production build PASS and diff check PASS. The full regression, full native harness and build were rerun after the last CSS correction. Focused native contracts and TypeScript/lint have identical non-CSS source hashes. `evidence/stabilization/final-summary.json` and `final-source-manifest.json` identify counts, logs, source hashes and timing; earlier pre-final-CSS passes are not counted twice. Actual browser evidence, final-head GitHub check and real Human UAT remain integration/acceptance gates. There is no newly identified business-policy decision from this review. Deployment is **not approved**. Human acceptance remains **NOT RUN** until a human performs and reports the bounded scenarios.
