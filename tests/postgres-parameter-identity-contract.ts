import assert from 'node:assert/strict';
import { provisionConfigurationCatalog } from '@/src/infrastructure/postgres/postgres-configuration-authoring';
import { randomUUID } from 'node:crypto';
import { DxtApplication } from '@/src/application/dxt-application';
import { bootstrapActionError } from '@/src/features/experiment-series/study-bootstrap-feedback';
import { createProductionSliceRepositories } from './explicit-scientific-repositories';
import { hydrateConfigurationPackages } from '@/src/infrastructure/postgres/configuration-hydrator';
import { configurationRepository, registeredConfigurationEditorKeys } from '@/src/mock/configuration-packages';
import { definitions } from '@/src/mock/reference';
import { InMemoryConfigurationRepository, validateConfigurationPackageVersion } from '@/src/domain/reference';
import type { SqlDatabase } from '@/src/infrastructure/postgres/sql-database';
import type { RunCreationRequest } from '@/src/application/run-creation';

/** A separate disposable fixture: two distinct exact definitions deliberately share a display label. */
export function sameLabelConfiguration() {
  const registry = structuredClone(configurationRepository.getConfigurationRegistry());
  const focus = registry.definitionDescriptors.find(d => d.revisionId === 'condition-focus-v1')!;
  focus.label = registry.definitionDescriptors.find(d => d.revisionId === 'condition-energy-v1')!.label;
  const pkg = registry.packages.find(p => p.id === 'config-package-photo-v1')!;
  assert.doesNotThrow(() => validateConfigurationPackageVersion(pkg, registry, definitions, registeredConfigurationEditorKeys),
    'configuration allows different definition IDs with the same display label');
  return new InMemoryConfigurationRepository(registry);
}

export async function parameterIdentityContract(db: SqlDatabase) {
  await provisionConfigurationCatalog(db, definitions);
  const configuration = await hydrateConfigurationPackages(db, ['config-package-photo-v1']);
  const app = new DxtApplication(createProductionSliceRepositories(db, configuration));
  const blank = await app.runs.previewCreation({seriesSlug:'dts-improvement', source:'BLANK', includeDraftOptions:true});
  const option = blank.options!.find(o => o.operation.items.some(d => d.definitionRevisionId === 'condition-energy-v1') && o.operation.items.some(d => d.definitionRevisionId === 'condition-focus-v1'))!;
  assert.ok(option);
  const pair = option.operation.items.filter(d => ['condition-energy-v1','condition-focus-v1'].includes(d.definitionRevisionId));
  assert.equal(pair.length, 2); assert.equal(pair[0].label, pair[1].label);
  assert.notEqual(pair[0].applicabilityId, pair[1].applicabilityId); assert.notEqual(pair[0].referenceId, pair[1].referenceId);
  const input: RunCreationRequest = {seriesSlug:'dts-improvement',source:'BLANK',sourceFingerprint:blank.sourceFingerprint,draft:{planningContract:'GROUPS_V2',subjects:[{id:'QA03-W01',displayLabel:'QA03-W01'}],operations:[{optionId:option.id,subjectIds:['QA03-W01'],point:null,parameterIds:[],items:pair.map((d,i)=>({applicabilityId:d.applicabilityId,value:String(i+1),subjectId:null,intentRole:i===0?'FIXED':'VARIED'}))}]}};
  const before = async () => ({
    runs: (await db.query('SELECT * FROM experiment_run ORDER BY run_id')).rows,
    assignments: (await db.query('SELECT * FROM run_assignment ORDER BY run_assignment_id')).rows,
    studies: (await db.query('SELECT * FROM study ORDER BY study_id')).rows,
    receipts: (await db.query('SELECT * FROM idempotency_record ORDER BY idempotency_record_id')).rows,
  });
  const unchanged = await before();
  const checked = await app.runs.previewCreation(input);
  assert.equal(checked.readiness.status, 'NOT_READY', 'Preview must not advertise a persistently ambiguous plan as READY');
  assert.ok(checked.readiness.missing.includes('More than one condition has the same name in this Operation. Ask the configuration administrator to resolve the ambiguity.'));
  assert.deepEqual(await before(),unchanged,'Preview remains read-only');
  await assert.rejects(app.runs.createFromPreview(input,checked.fingerprint,randomUUID()), /Complete and save the required execution conditions/);
  assert.deepEqual(await before(),unchanged,'rejected Create rolls back Run, assignments, sequence/version and receipt');

  // One identity is valid; a later Plan edit adding the other must also be rejected atomically.
  const single = structuredClone(input); single.draft!.operations[0].items.pop();
  const singlePreview = await app.runs.previewCreation(single);
  assert.equal(singlePreview.readiness.status,'READY');
  const saved = await app.runs.createFromPreview(single,singlePreview.fingerprint,randomUUID());
  const record = (await app.runs.loadPlanning(saved.id))!;
  const next = structuredClone(record);
  const extra = checked.snapshot.assignments[1];
  next.snapshot.assignments.push({...extra,id:'qa03-extra',processStepId:next.snapshot.steps[0].id});
  const beforePlan = await before();
  let error: unknown;
  try { await app.runs.savePlanning(next,randomUUID()); } catch (caught) { error=caught; }
  assert.match((error as Error)?.message ?? '', /Conditions with the same name cannot be resolved unambiguously/);
  assert.equal(bootstrapActionError(error,'run'),'More than one condition has the same name in this Operation. Ask the configuration administrator to resolve the ambiguity.');
  assert.deepEqual(await before(),beforePlan,'rejected Plan update cannot change historical persisted state');
  assert.deepEqual(await app.runs.loadPlanning(saved.id),record);
}
