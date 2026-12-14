'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { PassThrough } = require('node:stream');
const { fixture, serve, base, target } = require('./history-fixture');

const source =
  process.execArgv.includes('tsx/cjs') && !process.execArgv.includes('./server/tests/coverage-redirect.cjs');
const server = source ? '../' : '../../dist/server/';
const { config } = require(server + 'infra/config');
const { handle } = require(server + 'routes/routes');
const historyService = () => require(server + 'services/artifact-history');

async function httpFixture(t, withGit = true, rootName) {
  const callbacks = [];
  const register = (fn) => callbacks.push(fn);
  t.after(async () => {
    for (const cleanup of callbacks.reverse()) await cleanup();
  });
  const repo = fixture(register, withGit);
  return { ...repo, request: await serve(handle, config, repo.root, register, rootName) };
}

async function problem(response, status) {
  assert.equal(response.status, status);
  assert.match(response.headers.get('content-type'), /^application\/problem\+json/);
  const body = await response.json();
  assert.equal(body.status, status);
  for (const key of ['type', 'title', 'detail', 'instance']) assert.equal(typeof body[key], 'string');
  assert.equal('content' in body, false);
  return body;
}

test('canonicaliza el path y rechaza tipos, rutas y enlaces fuera de aidlc', async (t) => {
  const repo = fixture(t.after.bind(t), false);
  const aidlc = path.join(repo.root, 'aidlc');
  fs.mkdirSync(path.join(repo.root, 'fuera'));
  fs.writeFileSync(path.join(repo.root, 'fuera', 'nota.md'), '# Otra carpeta');
  fs.symlinkSync(path.join(repo.root, 'fuera'), path.join(aidlc, 'enlace'), 'junction');
  fs.mkdirSync(path.join(aidlc, 'dir.md'));
  const { canonicalArtifact } = historyService();
  assert.deepEqual(await canonicalArtifact(repo.root, aidlc, base.replace('/demo/', '/demo/./')), {
    gitPath: base,
    publicPath: base,
  });
  for (const input of [
    'fuera.md',
    'aidlc/notas.txt',
    'aidlc/enlace/nota.md',
    'aidlc/dir.md',
    'aidlc/../fuera/nota.md',
  ]) {
    await assert.rejects(canonicalArtifact(repo.root, aidlc, input), { status: 400 });
  }
  await assert.rejects(canonicalArtifact(repo.root, aidlc, 'aidlc/ausente.md'), { status: 404 });
});

test('C2 devuelve metadatos e historial exacto y C2b devuelve el blob seleccionado', async (t) => {
  const repo = await httpFixture(t);
  const history = await repo.request('history', { path: base });
  assert.equal(history.status, 200);
  const { meta, branch, versions } = await history.json();
  assert.deepEqual(meta, { path: base, intent: 'demo', unit: 'u4', stage: 'functional-design', branch: 'principal' });
  assert.equal(branch, 'principal');
  assert.deepEqual(
    versions.map((v) => v.id),
    [repo.third, repo.first],
  );
  assert.equal(versions[0].commit, repo.third);
  assert.equal(versions[0].revision, repo.third);
  assert.equal(versions[0].message, 'Actualiza base');
  assert.match(versions[0].timestamp, /Z$/);
  const response = await repo.request('content', { path: target, revision: repo.second });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { revision: repo.second, content: 'objetivo\n' });
  const empty = await repo.request('history', { path: 'aidlc/sin-historial.md' });
  assert.equal(empty.status, 200);
  assert.deepEqual((await empty.json()).versions, []);
});

test('C2 separa ausencia de repositorio y ausencia de archivo', async (t) => {
  const repo = await httpFixture(t, false);
  const response = await repo.request('history', { path: base });
  assert.equal(response.status, 200);
  const { branch, versions } = await response.json();
  assert.equal(branch, null);
  assert.deepEqual(versions, []);
  await problem(await repo.request('history', { path: 'aidlc/ausente.md' }), 404);
});

test('C2 y C2b coinciden en las revisiones regulares tras un cambio de tipo', async (t) => {
  const repo = await httpFixture(t);
  repo.git('update-index', '--cacheinfo', `160000,${repo.first},${base}`);
  const gitlink = repo.commit('El path pasa a ser una referencia de submódulo', false);
  repo.write(base, 'Markdown restaurado\n');
  const restored = repo.commit('Restaura el archivo Markdown');

  const history = await repo.request('history', { path: base });
  assert.equal(history.status, 200);
  const revisions = (await history.json()).versions.map((version) => version.revision);
  assert.deepEqual(new Set(revisions), new Set([restored, repo.third, repo.first]));
  for (const revision of revisions) {
    const response = await repo.request('content', { path: base, revision });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).revision, revision);
  }
  await problem(await repo.request('content', { path: base, revision: gitlink }), 404);
});

test('C2 y C2b usan la raíz configurada sin cambiar la ruta pública', async (t) => {
  const repo = await httpFixture(t, true, 'documentacion');
  const gitPath = base.replace(/^aidlc\//, 'documentacion/');
  repo.write(gitPath, 'Documento de la raíz configurada\n');
  repo.git('add', 'documentacion');
  const revision = repo.commit('Agrega documento a la raíz configurada', false);

  const history = await repo.request('history', { path: base });
  assert.equal(history.status, 200);
  const { meta, versions } = await history.json();
  assert.deepEqual(meta, { path: base, intent: 'demo', unit: 'u4', stage: 'functional-design', branch: 'principal' });
  assert.deepEqual(
    versions.map((version) => version.revision),
    [revision],
  );
  const response = await repo.request('content', { path: base, revision });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { revision, content: 'Documento de la raíz configurada\n' });
  await problem(await repo.request('history', { path: target }), 404);
  await problem(await repo.request('history', { path: gitPath }), 400);
});

test('C2b rechaza revisiones inválidas, de otro artefacto, ausentes o fuera de HEAD', async (t) => {
  const repo = await httpFixture(t);
  repo.git('checkout', '-b', 'otra');
  repo.write(base, 'otra rama');
  const other = repo.commit('Cambio en otra rama');
  repo.git('checkout', 'principal');
  await problem(await repo.request('content', { path: base, revision: 'HEAD' }), 400);
  await problem(await repo.request('content', { path: 'fuera.md', revision: repo.first }), 400);
  for (const revision of [repo.second, other, '0'.repeat(40)]) {
    await problem(await repo.request('content', { path: base, revision }), 404);
  }
  await problem(await repo.request('content', { path: target, revision: repo.first }), 404);
});

test('C2b devuelve exactamente 512 KiB íntegros y rechaza 512 KiB + 1', async (t) => {
  const repo = await httpFixture(t);
  const exact = 'á'.repeat(256 * 1024);
  repo.write(base, exact);
  const revision = repo.commit('Blob en el límite');
  repo.write(base, exact + 'x');
  const oversized = repo.commit('Blob fuera del límite');
  const response = await repo.request('content', { path: base, revision });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).content, exact);
  await problem(await repo.request('content', { path: base, revision: oversized }), 400);
});

test('Git acota stdout y stderr por separado y descarta los bytes en exceso', async () => {
  const { runGit } = historyService();
  for (const stream of ['stdout', 'stderr', 'none']) {
    const child = Object.assign(new EventEmitter(), {
      stdout: new PassThrough(),
      stderr: new PassThrough(),
      kill() {},
    });
    let killed = false;
    child.kill = () => {
      killed = true;
    };
    const result = runGit('.', ['log'], { stdout: 8, stderr: 4 }, (file, args, options) => {
      assert.equal(file, 'git');
      assert.ok(args.includes('log'));
      assert.equal(options.shell, false);
      return child;
    });
    child.stdout.write(Buffer.alloc(8));
    child.stderr.write(Buffer.alloc(4));
    if (stream !== 'none') child[stream].write(Buffer.alloc(1));
    child.emit('close', 0);
    if (stream === 'none') assert.equal((await result).stdout.length, 8);
    else await assert.rejects(result, /límite/);
    assert.equal(killed, stream !== 'none');
  }
});

test('C2 normaliza un fallo inesperado sin exponer detalles internos', async (t) => {
  const repo = await httpFixture(t);
  const log = t.mock.method(console, 'error', () => {});
  fs.writeFileSync(path.join(repo.root, '.git', 'HEAD'), 'inválido');
  const body = await problem(await repo.request('history', { path: base }), 500);
  assert.equal(body.instance, '/api/artifact/history');
  assert.equal(body.detail, 'No se pudo completar la operación.');
  assert.ok(!JSON.stringify(body).includes(repo.root));
  assert.equal(log.mock.callCount(), 1);
  assert.deepEqual(log.mock.calls[0].arguments[1], { status: 500, category: 'lectura-historial', path: base });
});

test('C2b descarta una salida exitosa pero incompleta respecto al tamaño declarado', async (t) => {
  const repo = fixture(t.after.bind(t));
  const { ArtifactHistoryHandler, runGit } = historyService();
  const runner = async (cwd, args, limits) => {
    if (args[0] === 'cat-file' && args[1] === 'blob') return { code: 0, stdout: Buffer.from('bas') };
    return runGit(cwd, args, limits);
  };
  const handler = new ArtifactHistoryHandler(
    { projectRoot: repo.root, root: path.join(repo.root, 'aidlc'), maxFile: 512 * 1024 },
    runner,
  );
  await assert.rejects(handler.content(base, repo.first), /no está completa/);
});
