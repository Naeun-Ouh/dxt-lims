import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { createServer } from 'node:net';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { PgDatabase } from '@/src/infrastructure/postgres/pg-database';

void test('official migration runner applies all approved migrations only to disposable development and verifies replay checksums', async () => {
  const bin = process.env.DXT_POSTGRES_BIN;
  assert.ok(bin, 'DXT_POSTGRES_BIN is required');
  const run = promisify(execFile);
  const directory = await mkdtemp(join(tmpdir(), 'dxt-migration-runner-'));
  const data = join(directory, 'data'), socket = join(directory, 'socket');
  await mkdir(socket);
  const port = await new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      assert.ok(address && typeof address === 'object');
      server.close((error) => error ? reject(error) : resolve(address.port));
    });
  });
  let started = false;
  let db: PgDatabase | undefined;
  try {
    await run(join(bin, 'initdb'), ['-D', data, '-U', 'dxt_test', '--auth=trust', '--no-locale', '--encoding=UTF8']);
    await run(join(bin, 'pg_ctl'), ['-D', data, '-l', join(directory, 'postgres.log'), '-o', `-p ${port} -h 127.0.0.1 -k ${socket}`, 'start', '-w']);
    started = true;
    const url = `postgresql://dxt_test@127.0.0.1:${port}/postgres`;
    db = new PgDatabase({ connectionString: url, max: 1 });
    const invoke = (stage: string) => run(process.execPath, ['scripts/migrate-production-slice-1.mjs'], { env: { ...process.env, DATABASE_URL: url, DXT_SCHEMA_STAGE: stage } });
    await assert.rejects(invoke(''), /disposable development environment/);
    assert.equal((await db.query("SELECT to_regclass('public.dxt_schema_migration') AS registry")).rows[0].registry, null, 'guard failure rolls the entire fresh migration transaction back');
    await invoke('disposable-development');
    const files = (await readdir('src/infrastructure/postgres/migrations')).filter((name) => /^\d{3}_.*\.sql$/.test(name)).sort();
    const expected = await Promise.all(files.map(async (name) => ({ name: name.replace(/\.sql$/, ''), checksum: createHash('sha256').update(await readFile(join('src/infrastructure/postgres/migrations', name))).digest('hex') })));
    assert.equal(expected.length, 22);
    assert.deepEqual((await db.query('SELECT name,checksum FROM dxt_schema_migration ORDER BY name')).rows, expected);
    const first = (await db.query('SELECT * FROM dxt_schema_migration ORDER BY name')).rows;
    await invoke('disposable-development');
    assert.deepEqual((await db.query('SELECT * FROM dxt_schema_migration ORDER BY name')).rows, first, 'replay does not change original migration receipts');
    await db.query("UPDATE dxt_schema_migration SET checksum='tampered-test-only' WHERE name='022_recipe_source_bindings'");
    await assert.rejects(invoke('disposable-development'), /checksum differs/);
  } finally {
    await db?.close();
    if (started) await run(join(bin, 'pg_ctl'), ['-D', data, 'stop', '-m', 'fast', '-w']);
    await rm(directory, { recursive: true, force: true });
  }
});
