# QA-02 — Legacy Operation-to-Group transition integrity

Status: **PASS for focused code/application and native PostgreSQL contracts; actual browser transition evidence is tracked in the QA register.**

Baseline examined: `a7c28c18e333d852e57a35c05690fe155cdb67d8` (validated product code `81a3a2118f4943b9e3e0f42d71288ed84235be41`). The fix below is subsequent agent-only source. Human UAT on port 55076 was not updated, navigated, reset or written by this investigation. Final integration commit is recorded by the parent report.

## Governing policy

`docs/enhancement/approved-directive.md`, D03, requires COMMON, ASSIGNED, SKIP, UNASSIGNED and missing values to remain distinct. Legacy absent membership must not automatically imply Skip or Unassigned. Unassigned is permitted with a warning; there is no new Run readiness gate. D02 retains Subject overrides and the interpretation of historical Runs.

## Actual caller and persistence trace

1. `src/features/experiment-series/run-draft-group-grid.tsx` passes each operation's actual `subjectIds` as `appliedSubjectIds` and its optional design into `OperationGroupEditor`.
2. `src/features/experiment-series/run-draft-group-edit.ts::prepareGroupDraft` deliberately leaves a legacy operation's absent design absent. `updateDraftDesign` projects only COMMON/ASSIGNED allocations into membership, retaining Subject-scoped assignments and removing only explicitly removed Group scopes.
3. `src/application/run-draft.ts::materializeRunDraft` applies explicit operation designs and calls `validateOperationDesign` before the existing Preview/Create boundary. Merely editing a group does not persist a Run.
4. `src/features/run-registration/plan-operation-design-editor.tsx` passes membership from the current snapshot into the same shared editor. Its callback uses `applyOperationDesign`; only removed Group assignments/Source bindings are pruned. Save Plan still uses the existing authorization, version/CAS, lock and repository boundary.
5. `engineering-grid.tsx` opens this editor only for GROUPS_V2. Existing legacy Plans are not automatically upgraded in place. A V2 copy can retain a legacy operation with no explicit design.

## Confirmed defect and reproduction

Before the fix, both Add Base and Add Split initialized an absent design with `commonOperationDesign(subjects.map(s => s.id))`. For W01 applied / W02 legacy-excluded, adding the group produced W01 UNASSIGNED **and W02 UNASSIGNED**. W02's former absence had been reinterpreted without a choice.

The Common action also initialized all Subjects as COMMON. An explicit SKIP therefore became COMMON, and an existing UNASSIGNED or legacy-excluded Subject became applied. The projection callbacks faithfully persisted this changed membership; they were not the source of the defect.

This was demonstrated by the concrete shared editor source and the initializers it invoked, not inferred from a screenshot. No existing UAT record was used for reproduction.

## Minimal correction

- New pure `operation-design-transition.ts` computes which Subjects require explicit classification before a mode transition.
- Adding a Group to legacy data asks only excluded Subjects to choose **Unassigned or Skip**. Previously applied Common Subjects enter the explicitly selected Group design as Unassigned, as before.
- Converting legacy exclusion to Common mode asks **Common or Skip**. Returning to Common asks the same for previously Unassigned Subjects.
- Existing explicit Skip always remains Skip. Existing Group assignments become Common on the explicit Common action.
- Until all required choices are provided, no new design is emitted by `onChange`. Cancel leaves the existing draft/plan unchanged. This is a transition-choice requirement, not a prohibition on saving Unassigned plans.
- The shared editor uses an inline transient chooser in KO/EN. Common-action wording now describes retained Skip instead of promising to apply every Subject.
- No new persisted allocation enum, entity, migration, permission, readiness rule, scientific value or Actual event is introduced. Existing Group removal cleanup and Subject overrides remain intact.

## New evidence

### Focused UI/application contract

Command: `node tmp/enhancement-focused.mjs tests/group-authoring-ui.test.tsx`

**14/14 PASS**, including three added QA-02 tests:

- Both Base and Split transitions reject implicit legacy exclusion conversion; incompatible choices remain unresolved; explicit Skip/Unassigned and Common/Skip choices project correctly; source data remains unchanged.
- Returning Common preserves explicit Skip, requires an explicit choice for Unassigned, and preserves Skip when regrouping.
- Transition output crosses `applyOperationDesign` / `validateOperationDesign` with correct membership and unchanged legacy snapshot/conditions.

Existing QA-01 sequencing and scoped values/role, Source-copy, legacy render and 1,000×25 collapsed-render contracts remained green in that focused file.

### Native PostgreSQL 18 contract

Command: `DXT_POSTGRES_BIN=/Volumes/Postgres-2.9.7-18/Postgres.app/Contents/Versions/18/bin node tmp/enhancement-focused.mjs tests/postgres-stable-plan-native.test.ts`

**1/1 harness PASS**. The enhanced `tests/postgres-operation-group-contract.ts` runs both Wafer and Specimen and proves:

- grouped→Common save/reload retains two explicit Skip Subjects and their absent operation membership;
- explicitly resolved Unassigned becomes Common only following the supplied choice;
- Subject override `0` survives the mode transition;
- Common→Group save/reload keeps Skip and converts the explicitly Common Subject to Unassigned;
- the original copied-from Run remains byte-structurally equal;
- existing stable physical Operation identity, CAS/race, locks and restart assertions pass.

The first new native assertion incorrectly searched a copied assignment by its original ID. The contract was corrected to resolve the copied assignment by its existing subject/operation/condition scope, respecting intentional identity remapping; the subsequent run passed. This was a test lookup error, not a product persistence defect.

TypeScript (`tmp/tsconfig.wp-ui.json`), changed-file oxlint and `git diff --check`: **PASS**.

Only disposable test PostgreSQL instances were created. Their harness stops/removes them in `finally`; no migration or grant was applied to Human/live data. Human acceptance remains independent and NOT RUN unless a participant reports otherwise.
