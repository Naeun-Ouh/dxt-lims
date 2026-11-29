# Final QA closure — bounded technical results

2026-11-29. This report supplements the accepted baseline; the canonical status is [qa-register.md](qa-register.md). Human acceptance is **NOT RUN**. PR27 remains Draft. No merge, production migration, live grant change, or Human application/data update is authorized or performed.

## Demonstrated defects corrected

1. Legacy excluded Subjects could be implicitly reclassified when switching Operation modes. Conversion now requires explicit intent for ambiguous exclusions and preserves existing Skip. Cancel does not mutate the draft. Existing references and persistence contracts remain.
2. A configuration catalog can contain distinct same-label Parameter definitions, but the established persisted Run contract disallows ambiguous assignment keys. Preview now reports the existing incompatibility before READY, instead of failing only at Create. Historical resolution remains unchanged.
3. A fresh criteria-free Study had no Next Action options because the catalog lookup depended on criteria. The existing exact configuration catalog supplies choices when criteria are absent; no Target or Evaluation is created.
4. Large Run copy/readiness repeatedly resolved the full assignment collection per Operation and Subject. Per-call indexes/caches preserve precedence, zero, roles and validation outcomes.
5. Plan initially projected every Group condition before a later collapse effect. Initial and newly loaded GROUPS_V2 Runs now collapse before projection; a per-projection Subject cache is shared by value and role reads, never reused across edits.
6. New Run matrix synchronization could choose a nested-loop anti join and repeatedly decode/compare all desired pairs. Typed uncorrelated membership replaces the cleanup query, preserving transaction, accepted key validation, deletion set and historical Run isolation. No schema change.

7. Actual browser scrolling exposed a CSS override on virtual spacer heights, limiting access to roughly the first 45 Operations. Removed the height override and isolated spacer cells from data-column styles. A 1,200×25 rendered regression checks the omitted-row height; final browser verification checks the last Operation.

## Actual browser evidence and limits

- QA02: legacy exclusion visible, explicit choice required, Cancel preserved state, Skip and Base selection observed. Native Common confirmation could not be controlled through the browser tool; final transition is covered by unit/native contracts, not claimed browser PASS.
- QA04: Source inheritance, explicit CLEAR, Group copy and reload; incompatible Recipe rejection with persisted Plan preserved; separate Sample-denied principal and direct Revision URL denial. CLEAR is distinct from inherited absence and denied access.
- QA05: independent exact-CMP process-only Run, synthetic retrospective Actual dates, readback and locked Plan in KO/EN. Nine matching and nine missing cells reflect one executed and one unrecorded Subject. Not full CMP Measurement/Analysis acceptance.
- QA08: synthetic conclusion and Next Action saved without Criteria; next Run preview/create and grouped Plan opened. SQL readback verifies stable Group IDs, allocation states, condition values/roles and exact pins.
- Screenshots are in [evidence/qa-closure/screenshots](evidence/qa-closure/screenshots). The AGENT data is synthetic and does not represent real research.
- QA01 delete-confirm/resequence/add remains blocked by browser native confirmation control. No confirmation override or product bypass was used.

## Remaining risks and release gates

- Device has no eligible exact executable configuration; no Device fixture was fabricated.
- Retrospective occurrence dates are retained, but independent entry-time/actor provenance is not represented separately on the current execution event/receipt. This requires Product/Architecture review; no events, locks or schema were invented.
- Activation intermittency remains OPEN. A controlled clock rollback is a sufficient mechanism, not proof of the original incident.
- New screenshots require GPT review. Human acceptance must come from the participant and be tied to the tested version.
- Hosted CI, clean checkout configuration, real identity, production-scoped grants, backup/restore rehearsal, serving profile and release approvals remain open. See [release-readiness-plan.md](release-readiness-plan.md).

## Protected Human environment

Writer: http://127.0.0.1:55076/runs/new?series=human-uat-pilot-specimen&from=blank

Frozen product: `81a3a2118f4943b9e3e0f42d71288ed84235be41`. Application file comparison across writer/viewer/denied copies found zero changes. No participant tab navigation or Human DB read/write was used for this task. New fixes are intentionally absent from that frozen environment; it must not be presented as acceptance of the closure product version. Any later version transition requires an explicit handoff while preserving participant records.

Final tested product: `1152c7cb6dd6fc8419af4b157eb604deb59ed864`. **408/408 full regression, 22/22 native PostgreSQL, TypeScript, changed-file lint, PostgreSQL-profile build and diff check PASS.** Final AGENT writer/viewer/denied ports56850/56852/56854 match321 source/configuration files with no differences. Actual1,200×25 Plan reaches its last Operation; Human usability acceptance remains separate.

Final source and validation totals are recorded in `evidence/qa-closure/final-validation.json` and the final PR27 closure comment.
