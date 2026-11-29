import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { createServer } from 'node:net';
import { promisify } from 'node:util';
import test from 'node:test';
import { PgDatabase } from '@/src/infrastructure/postgres/pg-database';
import { syncOperationDesign } from '@/src/infrastructure/postgres/operation-design';
import type { RunPlanningSnapshot } from '@/src/features/run-registration/planning-model';
import type { SqlSession } from '@/src/infrastructure/postgres/sql-database';

const uuid = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;
async function matrixCleanupContract(database: PgDatabase) {
  // Minimal storage isolates the planner regression. Full FK/authorization
  // contracts remain covered by the existing native Operation Group suite.
  await database.query(`CREATE TABLE run_operation(run_id uuid,run_operation_id uuid,design_mode text);
    CREATE TABLE run_subject_operation(run_id uuid NOT NULL,run_subject_id uuid NOT NULL,
      run_operation_id uuid NOT NULL,plan_state text NOT NULL,group_domain_id text,
      PRIMARY KEY(run_subject_id,run_operation_id));`);
  const runId = uuid(1), historicalRunId = uuid(2);
  await database.query(`INSERT INTO run_subject_operation
    SELECT $1,md5('old-subject-'||g)::uuid,md5('old-operation')::uuid,'SKIP',NULL
    FROM generate_series(1,30000) g`, [historicalRunId]);
  await database.query('ANALYZE run_subject_operation');
  const history = (await database.query('SELECT * FROM run_subject_operation ORDER BY run_subject_id')).rows;
  const subjects = new Map(Array.from({length:25},(_,i)=>[`S${i}`,uuid(100+i)]));
  const operations = new Map(Array.from({length:1200},(_,i)=>[`O${i}`,uuid(1000+i)]));
  const plan = {
    subjects: [...subjects.keys()].map(id=>({id})),
    steps: [...operations.keys()].map(id=>({id})),
    subjectOperationIds: Object.fromEntries([...subjects.keys()].map(id=>[id,[...operations.keys()]])),
  } as unknown as RunPlanningSnapshot;
  let cleanup: {sql:string;parameters:unknown[]} | undefined;
  const session: SqlSession = { query: async (sql,parameters=[]) => {
    if(sql.includes('DELETE FROM run_subject_operation l')) cleanup={sql,parameters};
    return database.query(sql,parameters);
  }};
  await database.query("SET statement_timeout='10s'");
  await syncOperationDesign(session,runId,plan,subjects,operations);
  assert.equal(Number((await database.query<{n:string}>('SELECT count(*) n FROM run_subject_operation WHERE run_id=$1',[runId])).rows[0].n),30000);
  assert.ok(cleanup);
  const explained=(await database.query<Record<string,unknown>>(`EXPLAIN (ANALYZE,FORMAT JSON) ${cleanup.sql}`,cleanup.parameters)).rows[0]['QUERY PLAN'];
  const serialized=JSON.stringify(explained);
  assert.match(serialized,/hashed SubPlan/);
  console.log(`30,000 desired pairs: hashed membership verified; historical and current Run scope tested.`);
  // Remove actual desired pairs, not only a no-op copy. Historical Run links
  // and their SKIP state must remain byte-for-byte identical.
  plan.subjectOperationIds.S0=plan.subjectOperationIds.S0.slice(1);
  plan.subjectOperationIds.S1=plan.subjectOperationIds.S1.slice(2);
  await syncOperationDesign(session,runId,plan,subjects,operations);
  const actual=(await database.query<{run_subject_id:string;run_operation_id:string;plan_state:string;group_domain_id:string|null}>('SELECT * FROM run_subject_operation WHERE run_id=$1',[runId])).rows;
  const expected=new Set(Object.entries(plan.subjectOperationIds).flatMap(([subject,steps])=>steps.map(step=>`${subjects.get(subject)}|${operations.get(step)}`)));
  assert.equal(actual.length,29997);
  assert.deepEqual(new Set(actual.map(row=>`${row.run_subject_id}|${row.run_operation_id}`)),expected);
  assert.ok(actual.every(row=>row.plan_state==='COMMON'&&row.group_domain_id===null));
  assert.deepEqual((await database.query('SELECT * FROM run_subject_operation WHERE run_id=$1 ORDER BY run_subject_id',[historicalRunId])).rows,history);
  // Empty desired set still removes only this Run's links.
  plan.subjectOperationIds=Object.fromEntries([...subjects.keys()].map(id=>[id,[]]));
  await syncOperationDesign(session,runId,plan,subjects,operations);
  assert.equal(Number((await database.query<{n:string}>('SELECT count(*) n FROM run_subject_operation WHERE run_id=$1',[runId])).rows[0].n),0);
  assert.deepEqual((await database.query('SELECT * FROM run_subject_operation WHERE run_id=$1 ORDER BY run_subject_id',[historicalRunId])).rows,history);
}

void test('native PostgreSQL 18 synchronizes a 1200 × 25 matrix without rescanning desired pairs', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'dxt-native-postgres-'));
  const postgresBin = process.env.DXT_POSTGRES_BIN;
  if (!postgresBin)
    throw new Error(
      'DXT_POSTGRES_BIN must point to a native PostgreSQL bin directory.',
    );
  const run = promisify(execFile);
  const dataDir = join(directory, 'data');
  const socketDir = join(directory, 'socket');
  await import('node:fs/promises').then(({ mkdir }) => mkdir(socketDir));
  const port = await new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const selected =
        typeof address === 'object' && address ? address.port : 0;
      server.close((error) => (error ? reject(error) : resolve(selected)));
    });
  });
  const initdb = join(postgresBin, 'initdb');
  const pgCtl = join(postgresBin, 'pg_ctl');
  await run(initdb, [
    '-D',
    dataDir,
    '-U',
    'dxt_test',
    '--auth=trust',
    '--no-locale',
    '--encoding=UTF8',
  ]);
  const start = () =>
    run(pgCtl, [
      '-D',
      dataDir,
      '-l',
      join(directory, 'postgres.log'),
      '-o',
      `-p ${port} -h 127.0.0.1 -k ${socketDir}`,
      'start',
      '-w',
    ]);
  const stop = () => run(pgCtl, ['-D', dataDir, 'stop', '-m', 'fast', '-w']);
  let running = false;
  let database: PgDatabase | undefined;
  try {
    await start();
    running = true;
    const connectionString = `postgresql://dxt_test@127.0.0.1:${port}/postgres`;
    database = new PgDatabase({ connectionString, max: 2 });
    await matrixCleanupContract(database);
    assert.match((await database.query<{server_version:string}>('SHOW server_version')).rows[0].server_version,/^18\./);
    await database.close();
  } finally {
    await database?.close().catch(() => undefined);
    if (running) await stop().catch(() => undefined);
    await rm(directory, { recursive: true, force: true });
  }
});
