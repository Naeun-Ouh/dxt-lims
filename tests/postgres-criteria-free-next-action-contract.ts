import assert from 'node:assert/strict';
import { DxtApplication } from '@/src/application/dxt-application';
import { ApplicationError, type DecisionRecord } from '@/src/application/repository-ports';
import { createNextRunPreview } from '@/src/features/run-registration/decision-continuation-model';
import { hydrateConfigurationPackages } from '@/src/infrastructure/postgres/configuration-hydrator';
import { provisionConfigurationCatalog } from '@/src/infrastructure/postgres/postgres-configuration-authoring';
import type { SqlDatabase } from '@/src/infrastructure/postgres/sql-database';
import { definitions } from '@/src/mock/reference';
import { createProductionSliceRepositories } from './explicit-scientific-repositories';
import { scientificTestPrincipal } from './postgres-reasoning-fixtures';

/** Run before any reasoning contexts are provisioned, on a new disposable DB. */
export async function criteriaFreeNextActionContract(db: SqlDatabase) {
  const criteriaCount = async () => Number((await db.query<{ count: string }>('SELECT count(*) FROM reasoning_criteria_revision')).rows[0].count);
  assert.equal(await criteriaCount(), 0, 'No Study or Run criteria exist in this fixture');
  await provisionConfigurationCatalog(db, definitions);
  await db.query("INSERT INTO configuration_access_scope(scope_kind,scope_owner_id) VALUES('GLOBAL','') ON CONFLICT DO NOTHING");
  for (const area of ['semiconductor-rd', 'material-rd']) {
    await db.query("INSERT INTO auth_org_unit(id,kind) VALUES($1,'AREA') ON CONFLICT DO NOTHING", [area]);
    await db.query("INSERT INTO configuration_access_scope(scope_kind,scope_owner_id,unit_id) VALUES('AREA',$1,$1) ON CONFLICT DO NOTHING", [area]);
    await db.query("INSERT INTO configuration_access_grant(id,scope_kind,scope_owner_id,principal_id,action,granted_by) VALUES($1,'AREA',$2,$3,'VIEW_CONFIGURATION',$3)", [`criteria-free-${area}`, area, scientificTestPrincipal]);
  }
  const config = await hydrateConfigurationPackages(db, ['config-package-photo-v1', 'config-package-material-rd-v1']);
  const app = new DxtApplication(createProductionSliceRepositories(db, config));
  for (const slug of ['dts-improvement', 'adhesion-material-optimization'] as const) {
    const created = await app.createRunFromStudy(slug, 'STUDY_DEFAULT', `criteria-free-create-${slug}`);
    const snapshot = (await app.runs.loadCreated(slug, created.runNumber))!;
    const state = await app.loadPersistedLifecycle(snapshot.id, 'ALL');
    assert.equal(state.interpretation, null);
    assert.deepEqual(state.targetBindings, []);
    if (slug === 'adhesion-material-optimization') {
      assert.deepEqual(state.measurementCatalog?.nextActionTypes, [], 'Unconfigured package does not gain fabricated continuation choices');
      assert.equal(await criteriaCount(), 0);
      console.log(`${slug}: unconfigured Next Action remains empty, no fabricated criteria PASS`);
      continue;
    }
    const choice = state.measurementCatalog?.nextActionTypes.find(t => t.active && t.code === 'DESIGN_NEXT_EXPERIMENT');
    assert.ok(choice, 'Exact configured Next Action is available without any Study/Run criteria');
    const preview = createNextRunPreview(snapshot, `${snapshot.id}-next`, []);
    const record: DecisionRecord = { context: {
      decision: { id: `criteria-free-judgment-${slug}`, experimentRunId: snapshot.id, evaluations: [], criterionAssessments: [],
        conclusion: 'Explicit isolated criteria-free continuation', reason: '',
        nextAction: { nextActionTypeDefinitionId: choice.id, note: 'Continue exploratory work' },
        recordedBy: scientificTestPrincipal, recordedAt: '2026-11-29T00:00:00Z' },
      decisionStatement: 'Explicit isolated criteria-free continuation', engineerEvaluationIds: [], targetAchievementReferences: [],
      targetScope: { subjectIds: [], operationIds: [] }, siteScopeLabel: null, destinationRunId: preview.snapshot.id,
    }, nextRunPreview: preview };
    const study = (await db.query<{ study_id: string }>('SELECT study_id FROM experiment_run WHERE run_domain_id=$1', [snapshot.id])).rows[0].study_id;
    const command = { commandId: `criteria-free-save-${slug}`, expectedVersion: 0 };
    await db.query("UPDATE study_access_grant SET active=false WHERE study_id=$1 AND principal_id=$2 AND action='AUTHOR_NEXT_ACTION'", [study, scientificTestPrincipal]);
    await assert.rejects(app.repositories.decision.saveByRun(snapshot.id, record, command), e => e instanceof ApplicationError && e.code === 'FORBIDDEN');
    await db.query("UPDATE study_access_grant SET active=true WHERE study_id=$1 AND principal_id=$2 AND action='AUTHOR_NEXT_ACTION'", [study, scientificTestPrincipal]);
    const invalid = structuredClone(record);
    invalid.context!.decision.nextAction!.nextActionTypeDefinitionId = 'not-pinned-next-action';
    await assert.rejects(app.repositories.decision.saveByRun(snapshot.id, invalid, { ...command, commandId: `${command.commandId}-invalid` }), e => e instanceof ApplicationError && e.code === 'VALIDATION');
    await app.repositories.decision.saveByRun(snapshot.id, record, command);
    const read = await app.loadPersistedLifecycle(snapshot.id, 'ALL');
    assert.equal(read.decisionContext?.decision.nextAction?.nextActionTypeDefinitionId, choice.id);
    assert.equal(read.decisionProvenance?.[0].contextId, null);
    const next = await app.createNextRun(slug, read, `criteria-free-next-${slug}`);
    assert.equal(next.provenance.sourceId, snapshot.id);
    assert.deepEqual(await app.repositories.run.getSnapshot(snapshot.id), snapshot);
    assert.equal((await app.loadPersistedLifecycle(next.id, 'ALL')).interpretation, null);
    assert.equal(await criteriaCount(), 0, 'Read/save/Next Run do not create Target or criteria context');
    console.log(`${slug}: zero Study/Run criteria, pinned Next Action, denied grant/unknown choice, judgment/readback/Next Run, unchanged source PASS`);
  }
}
