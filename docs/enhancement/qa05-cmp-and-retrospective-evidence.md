# QA-05 / QA-06 — Independent CMP and retrospective boundary

2026-11-29. **AGENT TEST ONLY, Human acceptance NOT RUN.** The only write destination was the new isolated AGENT database on port 55438, whose environment manifest explicitly has `humanUat: false`. No Human server/database, existing AGENT Run 1–5, live permissions or product code was changed by this scenario.

## Independent CMP scenario

The authorized `study.creation.options` call returned exact `config-package-cmp-v1` as an eligible `PROCESS_EXPERIMENT / CMP` context. A new separately labeled Study, `agent-qa05-cmp-retrospective`, was created through `study.create`. Explicit test grants were limited to that new Study and the existing isolated writer. No configuration definition or scientific policy was invented.

Using `run.preview` and `run.create.preview`, the fixture persisted Run 1 with two clearly synthetic Subjects (`AGENT-CMP-W01`, `AGENT-CMP-W02`), the configured `M2 CU CMP` Operation, Recipe `CU-R07`, exact equipment and configured condition values. Preview was READY; created Plan and readback matched. There are no Target/Evaluation prerequisites in this process-only test.

Routes on the final AGENT writer server (port supplied in the integrated QA register):

- `/series/agent-qa05-cmp-retrospective/runs/1/engineering-grid?view=plan`
- `/series/agent-qa05-cmp-retrospective/runs/1/engineering-grid?view=actual`

Machine-readable evidence: [CMP retrospective persistence](evidence/qa05-cmp-retrospective.json). The integration agent then inspected the actual browser at `http://127.0.0.1:55696`: Actual rendered **9 matching / 9 missing** comparison cells, and Plan Save was disabled with an explicit execution-evidence lock reason. Both KO and EN locked Plan screens were inspected. This is an independent CMP browser/persistence scenario, not a full CMP Human acceptance claim.

Screenshots:

- [CMP Actual, Korean](evidence/qa-closure/screenshots/qa05-cmp-retrospective-actual-ko.png)
- [Locked CMP Plan, Korean](evidence/qa-closure/screenshots/qa05-cmp-locked-plan-ko.png)
- [Locked CMP Plan, English](evidence/qa-closure/screenshots/qa05-cmp-locked-plan-en.png)

## Retrospective registration check and limitation

The test deliberately represents **synthetic** research performed before LIMS entry; it does not assert any real experiment took place. A new Actual event was authored through the existing lifecycle command and authorized repository boundary with start `2026-10-01T01:00:00Z` and end `2026-10-01T01:30:00Z`, during the 2026-11-29 test session.

Verified:

- Historical occurrence timestamps are accepted and read back unchanged.
- `source_system = DXT Manual` and an explicit synthetic `source_record_reference` are preserved.
- Persisting Actual locks the Plan with `Plan locked after execution evidence was recorded.` The Plan snapshot is unchanged.
- An attempted UPDATE of the newly created execution evidence is rejected by the immutable-evidence guard. No lock or history protection was removed.

**Provenance limitation remains:** current `recordActualExecution` sets `retrievedAt` to the entered event end/start time. Migration 002's `execution_event` and command receipt tables do not contain a separate server-recorded entry timestamp or recording-Principal column. Thus the persisted event/source provenance is preserved, but these records alone cannot prove *when and by whom* retrospective manual entry occurred. The JSON test-day is agent evidence, not an invented persisted audit field. This is reported for Product/Architecture assessment; no timestamp meaning, schema, workflow or Actual history was changed.

The first verification script used the wrong local assertion field (`lockedReason` instead of `PlanningWorkspaceRecord.lockReason`) after the fixture had already been persisted. A read-only continuation corrected the assertion, read the saved state and confirmed the real lock. The fixture was not deleted, reset or recreated. This was a test-script error, not a product Plan-lock failure.

## QA-06 Device eligibility

[Read-only exact configuration discovery](evidence/qa06-device-configuration.json) records all eligible contexts, package/profile pins and persisted experiment profiles. Eligible contexts are PHOTO, CMP and MATERIAL_RND. Persisted experiment profiles are Photo, CMP and Material. No eligible Device experiment profile/package was found.

Device-specific E2E is therefore **BLOCKED — no approved eligible exact Device configuration**. The 1,200-Operation Photo/Wafer browser scenario is useful scale evidence under QA-09; it must not be renamed a Device experiment. No Device catalog, device results or scientific defaults were fabricated. The next executable prerequisite is an approved Device configuration or identification of a real existing eligible one.
