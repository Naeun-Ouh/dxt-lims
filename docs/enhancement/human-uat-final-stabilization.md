# Final stabilization — fresh Human UAT

Prepared 2026-11-29. **Human acceptance: NOT RUN.** This is a clean, isolated participant environment, not evidence of Human PASS. No PR merge or production deployment is authorized.

## Exact environment

| Persona | Base URL | Intended use |
| --- | --- | --- |
| Writer | http://127.0.0.1:55076 | Researcher authoring, explicit test-only scientific and Sample capabilities |
| Viewer | http://127.0.0.1:55079 | Same Studies with explicit read access and no scientific writing |
| Denied | http://127.0.0.1:55080 | No organization membership, Study visibility or scientific grants |

- Specimen start: http://127.0.0.1:55076/runs/new?series=human-uat-pilot-specimen&from=blank
- Wafer start: http://127.0.0.1:55076/runs/new?series=human-uat-pilot-wafer&from=blank
- Specimen overview: http://127.0.0.1:55076/series/human-uat-pilot-specimen
- Wafer overview: http://127.0.0.1:55076/series/human-uat-pilot-wafer
- Sample registration/revisions: http://127.0.0.1:55076/samples
- Reference definitions: http://127.0.0.1:55076/reference
- Viewer Study: http://127.0.0.1:55079/series/human-uat-pilot-wafer
- Denied Study: http://127.0.0.1:55080/series/human-uat-pilot-wafer

New database: localhost port **55033**. Environment manifest: `tmp/enhancement-browser/human-uat-integration-Mt9oAi/environment.json`. Old UAT and AGENT databases were not reused or modified. The harness created two explicitly labeled Human Studies, exact fixture reference catalogs and explicit disposable test grants; **zero Runs, Samples, execution events and judgments** were present before participant testing. This is local development authentication, not SSO or production deployment readiness.

## Source identity

- Base commit: `f97d9807459f54a2c0e9438f69ca5d1990c807d8` on `codex/phase1-enhancement`, PR #27.
- Verified product-code commit: `81a3a2118f4943b9e3e0f42d71288ed84235be41`. All three server copies contain this exact app/src content. Later documentation-only commits do not change the running product.
- Uncommitted tracked patch SHA256 at copy time: `12d517622904542295685751b949f53913e5d5fec806551507758870f76c5749`.
- Aggregate tracked `app/` + `src/` content SHA256: `6211459e45059f2549b46e06d27dfba1c9677e88657d973eba856e6456cf054b`.
- Exact file hashes: environment `source-fingerprint.json`; source/HTTP verification: `http-readonly-verification.json`.
- Content-to-commit association is recorded in `evidence/stabilization/human-uat-environment.json`. Revalidate if application source changes again.

## Facilitator-only prerequisites

The Human environment already contains exact, synthetic reference packages `agent-integration-wafer-package` and `agent-integration-specimen-package`; the `agent-integration` namespace identifies reusable fixture references, not previous participant data. No Target or Evaluation criteria were created.

For the Source scenario only, a separately labeled test grant `human-uat-facilitator-source-definition` grants the new writer `AUTHOR_DEFINITION` in the `AREA semiconductor-rd` scope. The existing catalog API registered this exact association:

- Recipe: `EXP-R01`, exact `recipe-exp-r01-r1`.
- Source Parameter: `Material`, exact `condition-material-v1`.
- Package: `agent-integration-wafer-package`.

These are test reference prerequisites, not scientific observations or Run content. Registration did not create a Sample or Run. The viewer and denied users received no corresponding authoring grant. Evidence: environment `source-prerequisite.json`.

All values below are explicitly **UAT test inputs**, not scientific defaults or recommendations. Participant actions alone produce Human observations. Do not assist with button location until requested; record assistance separately. Stop a scenario if a P1 integrity/permission failure is observed, preserve the state, and record exact steps before fixing.

## Bounded participant scenarios

### 1. Exploratory Specimen Run — no criteria prerequisite

1. Open Specimen Blank Run; register object IDs `UAT-SP01` through `UAT-SP08` with visible labels.
2. Use Operation lookup to add **Cure twice**, retaining two independent Operation instances. Select other eligible process Operations only if needed for the participant's test.
3. Enter explicit test conditions (for example Cure Temperature `120`, Cure Time `30`); explain these are disposable examples, not a recommended process.
4. On the first Cure instance create Base and three Splits. Assign SP01 to Base, SP02/SP05 to Split 1, SP03 to Split 2, SP04 to Split 3; explicitly Skip SP07 and leave SP08 Unassigned. Assign SP06 explicitly to a chosen group.
5. Use Group condition `0` / `실험 변수` and a SP02 exception `5` / `고정 조건` for one numeric condition. Confirm SP05 uses the Group value, while SP02 uses its explicit exception. Empty SP02's exception and confirm it inherits rather than becoming Missing; restore if desired.
6. Create through the main action → nonpersistent confirmation → final create. Do not set Target, Evaluation criteria or Next Action. Confirm warnings distinguish Unassigned/missing from invalid inputs.
7. Reload Plan. Confirm exact IDs, instance order, allocation and effective conditions/roles persist. Confirm the second Cure instance remains independent.

Expected: exploratory creation works without criteria; scientific identity and values survive reload. Record actual participant experience, including unclear terms or required facilitator assistance.

### 2. QA-01 display sequencing, performed before any evidence locks Plan

1. In the editable first Operation remove Split 2. Remaining display is Base / Split 1 / Split 2, where the new Split 2 is the old Split 3.
2. Confirm that the old Split 3's Subject and condition connections remain attached. The removed group's members become Unassigned, not silently reassigned or Skipped.
3. Add a Split. Display is Base / Split 1 / Split 2 / Split 3. Save and reload.
4. If using technical detail for verification, check the surviving group's internal ID did not change. Do not require a researcher to understand technical IDs to judge the normal workflow.

Expected: contiguous display numbering with preserved references. This is Human validation of approved QA-01, not a new naming policy.

### 3. Sample Revision and exact Recipe Source linkage

1. Register an explicitly labeled `HUMAN-UAT-SOURCE-001` Sample; confirm registration creates Revision 1.
2. Explicitly create Revision 2 from R1. Confirm no new revision is created merely by opening or cancelling the form.
3. Start a Wafer Blank Run with `UAT-W01` through `UAT-W08`; select Exposure using `EXP-R01`. Configure Base/Splits and explicit test conditions; no criteria are required.
4. In the configured Material Source slot, select R1 at common scope, R2 at Group scope, and explicit CLEAR for one Subject in that Group. Confirm Group selection wins over common, and CLEAR does not fall back. Save/create and reload.
5. Open Sample usage and confirm exact Run/Revision linkage. Explicitly choose R1 as clone source while latest is R2; save R3. Confirm R3 clone origin is R1 while existing Run links remain exactly R1/R2.
6. Before recording Actual/judgment, optionally copy the Run and confirm Source choices remain pinned; never infer latest revision automatically.

Expected: explicit scope and exact immutable revision traceability; no MATERIAL assignment mirroring or old Run rewrite.

### 4. Plan versus Actual and Run judgment

1. Finish Plan edits first. Record Actual only for an explicitly applied Subject/Operation, using a deliberately different test condition from Plan.
2. Reload; confirm planned and actual values are distinguishable and that Actual does not overwrite Plan. Check that evidence-based Plan locking is explained.
3. On a Run without Target, criteria or individual Evaluation, enter a researcher Run judgment. Reason is optional. Save and reload without choosing Next Action.
4. Optionally choose an existing configured Next Action such as experiment completion and save a subsequent judgment. Confirm explicit choice and preserved prior history; do not expect automatic execution of a subsequent Run.
5. Measurement is optional for this process-only scenario. If the participant elects structured acquisition, first create a separate Run with an exact configured Measurement Operation/parameter/point. Do not treat a missing Measurement Plan as a universal first-Run gate.

Expected: Plan != Actual; judgment is Run-level and does not require fabricated criteria/results. Evidence locks are preserved.

### 5. Read-only, denial, KO/EN and view-only behavior

- After participant creates a Run, open its exact route using viewer port **55079**. Readback must work; scientific mutation must be unavailable.
- Open the same route using denied port **55080**. No private scientific data should be shown.
- Switch KO/EN. IDs, units, numeric values, group allocation and scope must not change. Check `고정 조건` / `실험 변수` and help text.
- Use focus/search/collapse and horizontal Subject scrolling. Returning to full view must not change participation or saved conditions.
- Existing automated 60×25 AGENT data is separate. Do not copy it into this clean Human environment merely to claim acceptance; a dedicated large-grid Human task may be scheduled separately.

## Recording and acceptance

For each scenario record: participant/date, exact route/Run, locale, actions, visible outcome, expected outcome, assistance, screenshot, and status **NOT RUN / IN PROGRESS / PASS / PASS WITH FOLLOW-UP / FAIL**. Separate observed facts from interpretation. Agent HTTP/database checks are never Human acceptance.

Bounded automatic regression reported by integration: **400 full tests PASS; 20 native PostgreSQL tests PASS**. Those results establish automated evidence only. The environment route checks are read-only; HTTP 200 alone proves page delivery, not successful user workflow or authorization. API permission readbacks are separately recorded.

Read-only preparation checks: all 24 page deliveries returned HTTP 200; writer and viewer Study identity returned 200, viewer scientific write flags were false, and denied Study identity/permissions returned generic 404. All three copied app/src trees matched the content fingerprint. After those checks, counts remained Runs 0 / Samples 0 / execution events 0 / judgments 0. Evidence: `docs/enhancement/evidence/stabilization/human-uat-environment.json`.

Remaining gates: actual participant completion, QA-01 browser confirmation and canonical QA mapping, PR review/CI checks, and any newly discovered P1. No merge/deploy approval follows from this document. Server processes are local and may stop when the host restarts; preserve the manifest/database and restart this environment rather than reseeding it.
