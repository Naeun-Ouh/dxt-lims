# QA-09 — First-render and expanded Grid projection

This is subsequent AGENT-only correction evidence. The Human UAT source at `81a3a2118f4943b9e3e0f42d71288ed84235be41` remains unchanged. Browser confirmation and final product commit are recorded in the canonical QA register.

## Confirmed path

The parent browser check of the actual 1,200 Operation × 25 Subject persisted Plan stalled for more than 20 seconds. `engineering-grid.tsx` initialized `collapsed` as an empty Set and only collapsed GROUPS_V2 in an effect. `projectEngineeringGridRows` therefore expanded all operation conditions during the first render, before the effect could run.

For every variable row, `subjectValues` ran `effectiveAssignments` independently for every Subject. The role projection then ran it again. Each call scanned the full snapshot assignments. Row virtualization occurred only after this projection, so it could not prevent the initial computation.

## Bounded correction

- `src/features/run-registration/engineering-grid.tsx`: GROUPS_V2 initializes collapsed on its first render. The collapse state is keyed by snapshot identity and interpretation contract; a changed Run uses collapsed defaults before projection. Guarded render-time state adjustment resets the key without an effect-driven expanded first pass. Existing legacy initial expansion and user expansion toggles remain.
- `src/features/run-registration/engineering-grid-model.ts`: each projection owns a lazy Subject→effective assignments map. Values and intent roles share this result. Collapsed operations cause no resolution calls. The map is not global and does not survive a new projection or snapshot edit.
- `src/features/run-registration/inline-model.ts`: `subjectValues` accepts an optional resolver; existing callers retain the current resolver by default. Precedence and invalid/zero/false/Skip semantics are unchanged.

No pagination/virtualization redesign, schema, authorization, scientific interpretation or readiness changes.

## Regression evidence

- `tests/group-authoring-ui.test.tsx`: **15/15 PASS**, including real `renderToStaticMarkup` of `EngineeringGrid` at **1,200×25**. Before effects, the render performs **zero** assignment-resolution iterations, renders at most 40 operation rows under the existing virtual window, and renders no variable rows. The isolated new first-render test reran after the final render-time reset adjustment: **1/1 PASS**.
- `tests/operation-design.test.ts`: **7/7 PASS**, including fully expanded **1,200×25** projection. Values and roles require exactly **25** resolver iterations, one per Subject. A subsequent edited snapshot reads `0 / VARIED`, proving the previous projection cache cannot leak stale data. The original snapshot retains its prior value.
- `tests/condition-consumers.test.ts`: **5/5 PASS**. Legacy interpretation, Subject-first zero/role precedence, invalid nonblank values, clearing/inheritance, non-applicable cells, and Actual Recipe consumers remain intact.
- Total focused suite result: **27/27 PASS**, not Human acceptance.

Commands use the existing isolated bundler `node tmp/enhancement-focused.mjs <test path>`. Changed-file oxlint and TypeScript use the existing workspace tooling. No server/database migration or Human data was needed for these tests.

Timing is diagnostic, not an acceptance threshold: the standalone first render completed in about 87 ms and the fully expanded projection regression in about 1.2–1.6 seconds on this machine. Actual browser timing must be reported separately; these figures are not an end-to-end browser performance claim.

## Actual browser follow-up and spacer correction

At product `7f553b0`, the page mounted and expanded a condition, but scrolling revealed that `.grid-spacer td { height: auto !important }` overrode React's inline omitted-row height: 30,030px became26px. This limited navigation to the early Operations. Final product `1152c7cb6dd6fc8419af4b157eb604deb59ed864` removes that override and scopes spacer cells away from sticky/compact data columns. The rendered regression verifies 30,186px for initially omitted rows.

Actual final AGENT route: `http://127.0.0.1:56850/series/agent-integration-wafer/runs/5/engineering-grid?view=plan`. Initial40tbody rows,31headers (6reference +25Subject), scrollHeight31,224px. Focusing the scroll viewport and Control+End reaches scrollTop30,659 and final sequence12000 (Operation1,200);30tbody rows remain rendered at the bottom. Final screenshot and DOM facts: [large-browser.json](evidence/qa-closure/large-browser.json), [last Operation](evidence/qa-closure/screenshots/qa09-operation1200-final-ko.png).

On the preceding product copy, first-Operation expansion displayed common0, Subjectoverride5/FIXED, Group0/VARIED and separate Skip/Unassigned; Tab moved Focus W01→W02; Subject25 jump scrolled horizontally1570px; Draft pagination moved1–50→51–100 of1200. The final product differs only by spacer CSS and its test. A later Subject25 selectOption attempt at the bottom timed out in the browser tool; no final-bottom combined horizontal claim is made. Large sequence labels can ellipsize in the narrow reference column (P2 follow-up).

Cold development navigation exceeded the browser command wait while Vite compiled (server18.5s including11.8s compile/6.8s render); the page subsequently loaded and interactions succeeded. This is not a production benchmark. QA09 remains PARTIAL for usability/performance acceptance, with the requested1200×25 actual browser scenario evidenced.
