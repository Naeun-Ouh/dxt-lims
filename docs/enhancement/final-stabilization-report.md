# PR #27 — final stabilization evidence

2026-11-29. Baseline `f97d9807459f54a2c0e9438f69ca5d1990c807d8`; branch `codex/phase1-enhancement`; PR27 remains unmerged. Validated product-code commit `81a3a2118f4943b9e3e0f42d71288ed84235be41`. Final reporting commit is recorded in the PR completion comment. **Human acceptance: NOT RUN.**

## Outcome and corrections

Four confirmed defects were corrected without new business policy, schema, authorization or QA-01 changes:

1. Group Draft's eight frozen reference columns inherited seven-column selectors. Header/body offsets diverged, Operation `th` was not frozen, and nested editing cells inherited sticky positioning. Dedicated selectors and explicit widths now preserve the reference block during Subject scrolling.
2. The official migration runner omitted approved migrations 019–022. Its explicit registry now includes them; SQL is unchanged. A real PostgreSQL runner contract checks the disposable-only guard, all 22 receipts/checksums, replay and mismatch rejection.
3. Explicit Source CLEAR (`revisionId=null`) was displayed as access denial because the initial failure sentinel was also null. Unlinked and denied rendering are now distinct; no persistence or permission semantics changed.
4. The English Subject override action overflowed its cell into adjacent Subjects. It now wraps within the same cell without changing editing behavior.

Additional regression coverage exercises simultaneous Run judgment writes (one success/one conflict), preserved provenance, administrator restrictions, revoked explicit grants and cross-organization denial in both Run-only and criteria-backed modes. Details: [five-perspective review](stabilization-review.md).

## QA-01–QA-13 accounting

The authoritative definitions for QA-02–QA-13 were not present in the available PR27 comments, checked-in documents or supplied approved directive. Existing A01–A35 requirements are in [acceptance traceability](acceptance-traceability.md). The following is deliberately not an invented mapping or blanket QA approval.

| Requested item | Status |
| --- | --- |
| QA-01 | Approved implementation retained unchanged. Automated regression passes. Browser preparation verified Base + three Splits and stable option IDs; the delete/confirm/resequence/add sequence remains **BLOCKED BY BROWSER AUTOMATION**, not PASS. The native confirmation was not exposed by the in-app browser dialog API, and click timed out. No product defect is inferred from that tooling limitation. Included as explicit Human UAT scenario. |
| QA-02 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |
| QA-03 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |
| QA-04 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |
| QA-05 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |
| QA-06 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |
| QA-07 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |
| QA-08 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |
| QA-09 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |
| QA-10 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |
| QA-11 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |
| QA-12 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |
| QA-13 | Definition unavailable; numbered sign-off not claimed. Named evidence below available. |

No repeated policy approval is requested. Canonical QA mapping and the remaining real browser confirmation are acceptance bookkeeping/gates, not authorization to redevelop approved behavior.

## Actual browser evidence — AGENT ONLY

All scientific writes were confined to a newly created synthetic AGENT database on port54270. Final-code browser server port54629; viewer54636; denied54638. Existing UAT databases were not reused. Evidence is agent verification, not Human usability acceptance.

| Check | Exact observation |
| --- | --- |
| Group Draft / repeated Operation | Wafer Run4-derived draft: two independent Exposure instances, eight Subjects, Base + three Splits. SP/W02-style explicit exception `5 / FIXED` survived moving its Subject from Split1 to Base. Skip and Unassigned remained separate. Draft was not created/saved. |
| Source inheritance/CLEAR | Common/Group exact Sample R1 displayed; Subject CLEAR did not inherit. Switching to parent showed exact `AGENT-STABILIZATION-SOURCE R1`; restoring CLEAR displayed unlinked rather than access denial. |
| Sample explicit revision | Browser saved R2 from R1; explicitly selected historical R1 while latest was R2, then saved R3. Readback shows R3 clone origin R1. Existing Wafer Run4 usage still points to R1 (two scoped links), not latest R3. Opening/cancelling the revision form did not create a revision. |
| Run-only judgment | Specimen Run1 without Target, result, individual Evaluation or Next Action: saved a labeled AGENT conclusion; saved history appeared. A separate viewer session read the exact conclusion but could not author it. |
| Plan versus Actual | Specimen Run1 Coat planned thickness20; browser recorded Actual21. Actual displayed `20 → 21`, Plan stayed20, nonparticipating Subject stayed N/A. Plan save/structure editing was locked with an evidence-protection reason. |
| Read-only / denied | Viewer scientific controls disabled or omitted with an actionable read-only message. Denied route displayed only `리소스를 사용할 수 없거나 접근 권한이 없습니다.` No private Run detail appeared. Backend denial/concurrency is independently covered by native contracts. |
| KO/EN | Group editing, Source scope and large Grid checked in both locales. IDs/values remained unchanged. Existing minor terminology debt is deferred below. |

### Large Grid

- Real browser fixture: **60 ordered Operations × 25 Wafers** (33 columns including reference columns), independent latest Run5 copy. First page50 Operations, second page10; details expand on demand. Separate SSR test covers1,000×25, which is not browser performance evidence.
- At1440px viewport, horizontally scrolled2458.5px. Header/body reference columns retained identical x coordinates `[59,103,147,313,403,483,573,653]` and widths `[44,44,166,90,80,90,80,156]`. Nested editing cells remained static rather than sticky.
- Page navigation, keyboard expansion, focus-only filtering and restoration worked. English action button after correction measured125.2px within142.2px cell.
- Across93 ordinary tables in public/dxt_sample, view-only focus/scroll/draft-edit interval retained identical aggregate SHA256: `9db604f704afdd7e2546699df9d17918e25ef797b322b0a7af12589615aaf7c9`. The subsequent explicit AGENT Sample/Actual/judgment saves are outside that interval. This proves no database write during that view-only check, not a general latency benchmark.

### Screenshots

All final screenshots below are actual browser captures of the synthetic AGENT environment. They are not Figma renders or Human acceptance.

- [Large Grid, KO](evidence/stabilization/screenshots/large-grid-ko.png)
- [Large Grid expanded, EN](evidence/stabilization/screenshots/large-grid-expanded-en.png)
- [Horizontal Subject scroll, EN](evidence/stabilization/screenshots/large-grid-horizontal-en.png)
- [Source CLEAR corrected, EN](evidence/stabilization/screenshots/source-clear-fixed-en.png)
- [Historical R1 clone → R3 / Run retains R1, KO](evidence/stabilization/screenshots/sample-revision-history-ko.png)
- [Run judgment without criteria, KO](evidence/stabilization/screenshots/run-judgment-without-criteria-ko.png)
- [Plan retained and locked after evidence, KO](evidence/stabilization/screenshots/plan-locked-after-actual-ko.png)

## Final automated validation

Source manifest and machine-readable results: [final-summary.json](evidence/stabilization/final-summary.json), [final-source-manifest.json](evidence/stabilization/final-source-manifest.json).

| Validation | Result |
| --- | --- |
| Full repository regression after final CSS/code | **400/400 PASS**, 0fail/skip |
| PostgreSQL18.7 native: full + Groups + Source + judgment + Sample + actual migration runner | **20/20 PASS**, six harnesses; includes real concurrent writes |
| TypeScript | PASS |
| Changed JS/TS lint against PR base | 70files PASS |
| PostgreSQL-profile production build | PASS |
| Diff whitespace check | PASS |

Whole regression, full native harness and build reran after final CSS. Focused native contracts/TSC/lint ran on identical non-CSS source hashes. No intermittent regression failure reproduced in these completed runs; this does not prove impossibility of an intermittent failure. No further optional full reruns were added after documentation-only changes.

Approved SQL remains unchanged:

| Migration | SHA256 |
| --- | --- |
| 019 | `64afdf6a2907299da7ccd34092a7f3bef1f6c17406a7deffb3bbbd15006cd271` |
| 020 | `c528cd6e01d5bce29364d806685c88c3e5b12fb0577407f43bdd48cc98eb6d14` |
| 021 | `5e50a09bfff94342afd7ac52fc9d5a44073ad5337acc6759031ae18ac3b9a020` |
| 022 | `572a09de743d7bb94ee0f8344d0742ba168e31ef7d730f18aaf8ae76d733b1f0` |

## Human UAT and release boundaries

**HUMAN UAT READY; acceptance NOT RUN.** New clean database55033; writer55076/viewer55079/denied55080. Zero Runs, Samples, execution events or judgments at handoff. [Exact routes and facilitator scenarios](human-uat-final-stabilization.md).

No unresolved confirmed P1 defect was found by the completed checks. Remaining gates: QA-01 actual confirmation/resequence browser check, canonical QA02–13 mapping, real Human acceptance and review. These prevent claiming complete QA sign-off or merge readiness.

GitHub CI is **not configured**: no tracked workflows and no reported workflow/status checks at the baseline. Final-head metadata is recorded in the PR completion comment. Mergeability alone is not CI or acceptance. Deployment is **NOT READY / NOT AUTHORIZED**: pilot trusted-principal identity, disposable-only migrations, ignored hosting configuration prerequisite, and release acceptance gates remain. PR26, existing UAT and live grants are protected; no merge or deployment performed.

Deferred P2/P3: narrow English focus-header wrapping, legacy KO Evaluation counter suffix `목표s` / English Criteria label, older Plan participation wording, broad README/deployment documentation refresh. No unrelated UI or domain work added.
