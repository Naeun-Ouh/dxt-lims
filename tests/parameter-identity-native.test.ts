import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { createServer } from 'node:net';
import { promisify } from 'node:util';
import test from 'node:test';
import { PgDatabase } from '@/src/infrastructure/postgres/pg-database';
import { seedProductionSlice } from '@/src/infrastructure/postgres/slice-seed';
import { seedScientificTestPrincipal } from './postgres-reasoning-fixtures';
import { provisionMeasurementReferences } from '@/src/infrastructure/postgres/measurement-references';
import { definitions } from '@/src/mock/reference';
import { provisionReasoningContexts } from '@/src/infrastructure/postgres/reasoning-context';
import { lifecycleAuthoringProfiles } from '@/src/mock/lifecycle-authoring';
import { parameterIdentityContract, sameLabelConfiguration } from './postgres-parameter-identity-contract';
import { readdir } from 'node:fs/promises';
void test('native PostgreSQL 18 rejects same-label distinct Parameter assignments without partial persistence', async () => {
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
    for (const file of (await readdir('src/infrastructure/postgres/migrations'))
      .filter((f) => /^\d{3}.*\.sql$/.test(f))
      .sort())
      await database.query(
        await readFile(
          join('src/infrastructure/postgres/migrations', file),
          'utf8',
        ),
      );
    await seedProductionSlice(database, sameLabelConfiguration());
    await seedScientificTestPrincipal(database);
    await provisionMeasurementReferences(database, definitions);
    await provisionReasoningContexts(database, lifecycleAuthoringProfiles);
    await parameterIdentityContract(database);
    assert.match((await database.query<{server_version:string}>('SHOW server_version')).rows[0].server_version,/^18\./);
    await database.close();
  } finally {
    await database?.close().catch(() => undefined);
    if (running) await stop().catch(() => undefined);
    await rm(directory, { recursive: true, force: true });
  }
});
