# Bounded release-readiness plan

2026-11-29. Baseline PR27 `a7c28c18e333d852e57a35c05690fe155cdb67d8`, product-code commit `81a3a2118f4943b9e3e0f42d71288ed84235be41`. **Plan only; no workflow, identity integration, production migration or deployment executed.** PR27 stays Draft. Local trusted-Principal Human UAT readiness is not public release readiness.

## Current evidence and remaining gates

| Gate | Current evidence | Release requirement | Owner / result |
| --- | --- | --- | --- |
| Automated reproducibility | Accepted 400/400 full regression, 20/20 native PostgreSQL, TypeScript, changed-file lint and PostgreSQL-profile build. `evidence/stabilization/final-summary.json` identifies scope. | Reproduce from clean checkout at the release SHA, with pinned tools and all six native harnesses, then require these checks on the integration PR. | Engineering; **BLOCKED — CI not implemented**. |
| Product acceptance | Agent evidence and conditional Product acceptance exist. | Human-reported QA12 and remaining QA register gates; preserve exact tested version. | Human/Product; **NOT RUN / pending**, never delegated to automation. |
| Real identity | `developmentPrincipalId` accepts only server configuration `DXT_AUTH_PROVIDER=server-development` plus `DXT_DEV_PRINCIPAL`; active Principal is looked up server-side. | An approved real-user identity/session boundary before multi-user or external exposure. | Product/Security + Engineering; **BLOCKED** for production. |
| Clean build/config | `vite.config.ts` imports ignored `.openai/hosting.json`; local evidence supplied it. | Document and test an explicit nonsecret deployment config input and reproducible build without a developer's home directory, ignored UAT copies or installed globals. | Engineering; **BLOCKED — clean checkout not yet proven**. |
| Schema rollout/recovery | Runner now registers 001–022, verifies hashes and uses one transaction/advisory lock. New lifecycle migrations remain disposable-only. | Separate rollout approval, backup/restore rehearsal and documented recovery criteria. | Architecture/DB owner; **BLOCKED**, no rollout authorized. |
| Environment grants | Shared explicit scientific authority is implemented and tested. | Environment-specific approved users, scopes and least-privilege runtime role; no copied development grants. | Security/Data owner; **BLOCKED** for production. |
| Runtime deployment | `dev=vinext dev`, `build=vinext build`, `start=wrangler dev --config dist/server/wrangler.json`; PostgreSQL profile disables Cloudflare plugin. | Select and validate the actual serving profile, TLS/session/network/DB configuration and operational monitoring. Do not assume local `start` is a production PostgreSQL launch command. | Platform/Engineering; **BLOCKED**. |
| Activation stability | Original interval failure cause remains unconfirmed. | Retain QA10 as open; establish cause or obtain an explicit release risk disposition based on preserved evidence. | Engineering/Product; **PARTIAL / OPEN**. |

## 1. Reproducible GitHub CI

No tracked `.github/workflows` exists at this baseline. Passing local commands and mergeability must not be labeled passing GitHub CI. A later bounded CI implementation should:

1. Trigger on PR and release-branch push; use read-only repository permissions, immutable action versions, concurrency cancellation for superseded commits, no production secrets and no deployment step.
2. Pin a supported Node 22 patch version (package minimum is 22.13.0), npm and native PostgreSQL 18 patch version; record versions. Use `npm ci` against `package-lock.json`; cache dependency downloads, not test DBs or UAT snapshots.
3. Run type checking with a tracked CI config that excludes generated `tmp`/build directories. Current `tsconfig.json` includes all `**/*.ts[x]` and excludes only `node_modules`; the accepted local check used a temporary exclusion for `tmp`. Make this explicit in the CI implementation, not a hidden developer workaround.
4. Run full regression via `npm test`; fail on any nonzero exit. Run the native aggregate via `npm run test:postgres-native`, plus `tests/postgres-stable-plan-native.test.ts`, `tests/recipe-source-native.test.ts`, `tests/run-judgment-native.test.ts`, `tests/postgres-sample-runtime.test.ts` and `tests/migration-runner-native.test.ts`. The aggregate alone does **not** reproduce the accepted 20-case coverage. Supply both `DXT_POSTGRES_BIN` and `DXT_TEST_POSTGRES_BIN`; the latter is used by judgment. Add a checked-in focused bundler/runner rather than depending on ignored `tmp/enhancement-focused.mjs`.
5. Provision each native harness's own ephemeral cluster with a non-root CI user. Do not pass a real `DATABASE_URL`, fixture seed command or live grant into these jobs. Fail when required native binaries are absent; no silently skipped database gate.
6. Enforce changed-file lint with a documented baseline for existing repository-wide lint debt. Do not declare repository-wide lint clean from changed-file results. Run `git diff --check` and `DXT_REPOSITORY=postgres npm run build` against an explicit test config.
7. Archive commit SHA, dependency/tool versions, test totals/skips, build logs, source/SQL hashes and first-failure diagnostics. Treat Activation failure as failure; no automatic rerun-to-green. Do not expose environment secrets in artifacts.
8. Establish required checks in repository branch protection only after the workflow proves reproducibility. Browser evidence remains separately identified; Human acceptance is not a CI job.

## 2. Real user authentication boundary

Current authorization is real scoped authorization behind a trusted development identity, **not** a real multi-user login implementation. Keep the existing Human pilot bound to loopback/private access. Before external deployment, approve the identity provider and session lifecycle, trusted subject-to-Principal mapping, disabled-user and revocation behavior, cookie/CSRF boundary and audit attribution. Validate login/logout/expiry/revocation and spoofing rejection in a disposable environment.

Do not accept request-supplied Principal IDs, give Study creators scientific permissions automatically, or use Admin as a scientific bypass. The integration must retain `dxt_explicit_scientific_access_reason` and current resource visibility checks. Existing contract coverage for explicit grants, revocation and cross-organization denial is reused; add identity-boundary tests when that integration is implemented. No production identity policy is silently selected by this plan.

## 3. Clean checkout and deployment configuration

Use a new checkout with no `tmp`, `.env`, `.openai`, `.wrangler`, build outputs, caches or symlinked developer dependencies. Reproduce `npm ci`, type/lint/test gates and PostgreSQL-profile build. Resolve the `.openai/hosting.json` import using a documented, nonsecret configuration template or a bounded configuration refactor; do not copy the existing local project identifier as production configuration.

Choose the target runtime explicitly. `vite.config.ts` has different plugins for PostgreSQL versus the Cloudflare local binding profile, and `package.json`'s start script uses Wrangler development mode. Validate the emitted server artifact and launch command on the chosen staging runtime, PostgreSQL connectivity/TLS/pooling, health checks, static assets and reverse-proxy origins. Record build-time versus runtime settings and fail-closed behavior for missing repository/auth settings. Stage uses separate credentials and data; no UAT connection or seed fallback.

## 4. PostgreSQL migration, backup and recovery

The existing runner `scripts/migrate-production-slice-1.mjs` retains checksum receipts, an advisory transaction lock, rollback and the `DXT_SCHEMA_STAGE=disposable-development` guard for unapplied migration 016+. This plan does not bypass that guard or authorize setting it against a real environment.

Before a separately approved rollout:

1. Inventory the destination schema receipts and exact SQL SHA-256 files 001–022. Stop on unknown/checksum-mismatched migrations; never edit an applied file in place. Confirm required PostgreSQL version, database roles, extensions and storage capacity.
2. Produce an encrypted database backup and roles/configuration inventory under approved access. Define retention, owner, recovery time objective and recovery point objective before rollout. If point-in-time recovery is required, configure and verify WAL archival separately.
3. Restore the backup into a new isolated staging cluster. Verify counts and invariants, exact Sample Revision links, historical Run snapshots/results/judgments, criteria provenance and explicit access resolution. A successful backup command alone is not recovery evidence.
4. Apply the approved migration procedure only to that restored disposable copy; record duration, locking, receipt hashes, schema diff and rollback behavior. Use current migration-runner native contract as existing mechanism evidence, not as evidence of production data-volume readiness.
5. Document cutover/maintenance needs, who may execute, and stop thresholds. For failed transactional migration, confirm rollback/unchanged receipts. For failure after successful migration, prefer an approved forward correction; any restoration must explicitly address writes made since backup. Do not restore over existing records without recovery authorization.
6. Production execution remains a separate release approval. No destructive down migration or automatic recreation of data is proposed.

## 5. Environment-specific authorization

Inventory the runtime DB role and explicit user/Study/configuration/Sample scopes independently for staging and production. Use the existing read-only access inventory (`scripts/audit-scientific-access.ts` and `src/infrastructure/postgres/scientific-access-inventory.ts`) after its environment is explicitly selected. Review role templates in `docs/implementation/issue-9/runtime-role-template.sql`; a template is not authorization to apply grants.

A reviewed bootstrap must avoid superuser/broad schema-owner runtime access, trusted development fixture users, inherited creator privileges and live-grant copying. Validate server-side author attribution and denied/read-only behavior using test principals. Store credentials in the selected platform's secret manager; rotate by environment. Do not change live permissions during this readiness task.

## 6. Ordered release gates

1. Finish the canonical QA register with honest PASS/PARTIAL/NOT RUN/BLOCKED/DEFERRED statuses and exact product SHA; preserve unresolved Activation evidence.
2. Collect Human acceptance on the prepared frozen Human version. Any new fixes are tested in AGENT first and require an explicitly communicated version transition for Human retest, without clearing participant data.
3. Implement clean CI/config packaging and demonstrate required checks at the exact release candidate.
4. Approve and validate real identity, environment authorization and target deployment runtime.
5. Complete staging backup/restore/migration rehearsal and approve the production runbook.
6. Product/Architecture/Security/Operations release approval precedes merge and deployment. No merge, production migration, public exposure or production deployment is performed by this plan.

QA13 is **PARTIAL**: a bounded readiness plan and existing local validation are available; the release gates above remain open. QA12 remains controlled solely by real human observations.
