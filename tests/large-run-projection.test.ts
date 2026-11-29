import test from 'node:test';
import assert from 'node:assert/strict';
import { conditionInterpretationChanges, prospectiveConditions } from '@/src/application/condition-resolution';
import { executionReadiness } from '@/src/application/execution-readiness';
import { materialRunPlanningSnapshot } from '@/src/features/material-rd/material-rd-scenario';
import { configurationRepository } from '@/src/mock/configuration-packages';
import { definitions } from '@/src/mock/reference';
import type { RunPlanningSnapshot } from '@/src/features/run-registration/planning-model';

function largePlan(count=1200):RunPlanningSnapshot {
  const plan=structuredClone(materialRunPlanningSnapshot);
  const template=plan.steps.find(s=>s.id==='material-cure')!;
  template.context={areaDefinitionRevisionId:'area-material-rd-v1',equipmentReferenceId:'equipment-material-manual-r1',moduleReferenceId:null,areaLabel:'Material R&D',equipmentLabel:'Manual',moduleLabel:''};
  const condition=plan.assignments.find(a=>a.processStepId===template.id&&!a.subjectId)!;
  plan.conditionResolution='GROUPS_V2'; plan.measurements=[];
  plan.subjects=Array.from({length:25},(_,i)=>({id:`TEST-SP${i+1}`,displayLabel:`SP${i+1}`,type:'SPECIMEN'}));
  plan.steps=Array.from({length:count},(_,i)=>({...template,id:`operation-${i}`}));
  plan.subjectOperationIds=Object.fromEntries(plan.subjects.map((s,i)=>[s.id,i===24?[]:plan.steps.map(o=>o.id)]));
  plan.operationDesign=Object.fromEntries(plan.steps.map(o=>[o.id,{mode:'GROUPED',groups:[{id:`${o.id}-base`,kind:'BASE',name:'Base'},{id:`${o.id}-split`,kind:'SPLIT',name:'Split'}],allocations:Object.fromEntries(plan.subjects.map((s,i)=>[s.id,i===24?{state:'SKIP'}:{state:'ASSIGNED',groupId:`${o.id}-${i<12?'base':'split'}`}]))}]));
  plan.assignments=plan.steps.flatMap(o=>[
    {...condition,id:`${o.id}-common`,processStepId:o.id,subjectId:null,groupId:null,value:'10',intentRole:'FIXED'},
    {...condition,id:`${o.id}-group`,processStepId:o.id,subjectId:null,groupId:`${o.id}-split`,value:'20',intentRole:'VARIED'},
    {...condition,id:`${o.id}-subject`,processStepId:o.id,subjectId:plan.subjects[12].id,groupId:null,value:'0',intentRole:'FIXED'},
  ] as RunPlanningSnapshot['assignments']);
  return plan;
}

function countAssignmentReads(plan:RunPlanningSnapshot){
  const assignments=plan.assignments;let reads=0;
  const counted={...plan,get assignments(){reads++;return assignments;}};
  return {snapshot:counted,reads:()=>reads};
}

void test('1,200 Operations × 25 Subjects compare once per Subject, preserve priority/Skip and detect value/role changes',()=>{
  const source=largePlan();const original=JSON.stringify(source);
  const next=structuredClone(source);
  const changed=next.assignments.find(a=>a.id==='operation-1199-group')!;
  changed.value='21';changed.intentRole='FIXED';
  const before=countAssignmentReads(source),after=countAssignmentReads(next);
  const changes=conditionInterpretationChanges(before.snapshot,after.snapshot);
  assert.equal(changes.length,11,'Group applies to 12 Subjects, but one has explicit zero; skipped Subject is absent');
  assert.ok(changes.every(c=>c.before==='20'&&c.after==='21'&&c.beforeRole==='VARIED'&&c.afterRole==='FIXED'));
  assert.ok(before.reads()<=26&&after.reads()<=25,`whole-run assignment reads must be Subject-bounded, got ${before.reads()}/${after.reads()}`);
  assert.equal(JSON.stringify(source),original,'comparison cannot mutate source');
  assert.deepEqual(conditionInterpretationChanges(source,prospectiveConditions(source)),[],'copy of V2 does not reinterpret values');
});

void test('1,200 Operation readiness resolves once per Subject and retains invalid-value rejection',()=>{
  const source=largePlan();const counted=countAssignmentReads(source);
  const ready=executionReadiness(counted.snapshot,configurationRepository,definitions);
  assert.equal(ready.execution.status,'READY',JSON.stringify(ready));
  assert.equal(ready.measurement.status,'NOT_CONFIGURED');
  assert.ok(counted.reads()<=26,`whole-run resolution must not repeat per Operation/definition: ${counted.reads()}`);
  const invalid=structuredClone(source);invalid.assignments.find(a=>a.id==='operation-1199-subject')!.value='not-a-number';
  const rejected=executionReadiness(invalid,configurationRepository,definitions);
  assert.equal(rejected.execution.status,'NOT_READY');
  assert.ok(rejected.execution.missing.some(m=>m.includes('Cure Temperature')));
});
