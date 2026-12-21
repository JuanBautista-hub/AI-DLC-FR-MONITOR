'use strict';
const test = require('node:test');
const { performance } = require('node:perf_hooks');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { terminalFiles } = require('../../dist/server/services/terminal-files');
const { sessionEdits } = require('../../dist/server/services/session-edits');

test('complemento con configuración previa, HTTP y observador publican el orden real en menos de un segundo', async (t) => {
  const { config } = require('../../dist/server/infra/config');
  const { edits } = require('../../dist/server/services/session-edits');
  const { stopEditObserver } = require('../../dist/server/services/edit-observer');
  const { handleTerminalFile } = require('../../dist/server/routes/terminal-file-routes');
  const { pluginConfig } = require('../../dist/server/adapters/pty-adapter');
  const store = require('../../dist/server/services/store');
  const root = fs.mkdtempSync(path.resolve('terminal-observer-'));
  const old = config.projectRoot;
  const server = require('node:http').createServer((req, res) => handleTerminalFile(req, res, req.url));
  t.after(() => {
    stopEditObserver();
    edits.reset();
    server.close();
    config.projectRoot = old;
    fs.rmSync(root, { recursive: true, force: true });
  });
  config.projectRoot = root;
  const events = [];
  t.mock.method(store, 'publish', (event) => events.push(event));
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const plugin = require('node:url').pathToFileURL(path.resolve('scripts/terminal-edits.mjs')).href;
  const merged = JSON.parse(pluginConfig('{"plugin":["otro"]}', plugin));
  const init = (await import(merged.plugin[1])).default;
  const hook = await init({}, { key: edits.start(root), port: server.address().port });
  for (const name of ['a.ts', 'b.ts']) {
    const file = path.join(root, name);
    fs.writeFileSync(file, 'texto');
    fs.utimesSync(file, 1, name === 'a.ts' ? 1 : 2);
    await hook.event({ event: { type: 'file.edited', properties: { file } } });
  }
  assert.equal(events.at(-1).files[0].path, 'b.ts');
  const start = performance.now();
  fs.writeFileSync(path.join(root, 'otro.ts'), 'tercero');
  fs.writeFileSync(path.join(root, 'a.ts'), 'nuevo');
  while (events.at(-1).files[0].path !== 'a.ts' && performance.now() - start < 1000)
    await new Promise((done) => setTimeout(done, 10));
  assert.deepEqual(
    events.at(-1).files.map((f) => f.path),
    ['a.ts', 'b.ts'],
  );
  assert.ok(performance.now() - start < 1000);
});

test('solo acepta notificaciones de la sesión actual y conserva el orden', () => {
  const edits = sessionEdits();
  const key = edits.start('p');
  assert.equal(edits.accepts('p', 'otra'), false);
  assert.equal(edits.accepts('p', key), true);
  edits.record('a.ts');
  edits.record('b.ts');
  edits.record('a.ts');
  assert.deepEqual(
    edits.list('p').map((f) => f.path),
    ['a.ts', 'b.ts'],
  );
  assert.deepEqual(edits.list('otro'), []);
  edits.start('p');
  assert.equal(edits.accepts('p', key), false);
  assert.equal(edits.list('p').length, 2);
  edits.reset();
  assert.deepEqual(edits.list('p'), []);
});

test('aísla historiales y reordena solo rutas ya atribuidas', () => {
  let context = 'uno';
  const history = sessionEdits(() => context);
  history.start('p');
  history.record('a', 1);
  history.record('b', 2);
  context = 'dos';
  assert.deepEqual(history.list('p'), []);
  history.record('c', 3);
  context = 'uno';
  history.refresh((name) => (name === 'a' ? 4 : 2));
  assert.deepEqual(
    history.list('p').map((f) => f.path),
    ['a', 'b'],
  );
});
test('integra el complemento una sola vez y mantiene configuración previa', () => {
  const { pluginConfig } = require('../../dist/server/adapters/pty-adapter');
  const base = { model: 'local', plugin: ['otro'] };
  const first = pluginConfig(JSON.stringify(base), 'visor');
  assert.deepEqual(JSON.parse(pluginConfig(first, 'visor')), { ...base, plugin: ['otro', 'visor'] });
  assert.equal(pluginConfig('{', 'visor'), null);
});
test('permite recuperar un original ausente sin recrearlo', (t) => {
  const files = setup(t);
  assert.throws(() => files.write('ausente.md', 'texto', null, 'ausente.md'), { status: 403 });
  files.write('ausente.md', 'texto', null, 'otra.md');
  assert.equal(files.read('otra.md').content, 'texto');
  assert.throws(() => files.read('ausente.md'), { status: 404 });
});

function setup(t) {
  const root = fs.mkdtempSync(path.resolve('terminal-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'a.ts'), 'original');
  return terminalFiles(root, 1024);
}
test('guarda texto con la versión leída', (t) => {
  const files = setup(t);
  const a = files.read('a.ts');
  files.write('a.ts', 'nuevo', a.version);
  assert.equal(files.read('a.ts').content, 'nuevo');
});
test('impide perder una versión externa', (t) => {
  const files = setup(t);
  assert.throws(() => files.write('a.ts', 'nuevo', 'anterior'), { status: 409 });
  assert.equal(files.read('a.ts').content, 'original');
});
test('copia sin tocar el original', (t) => {
  const files = setup(t);
  files.write('a.ts', 'local', null, 'b.ts');
  assert.equal(files.read('b.ts').content, 'local');
  assert.equal(files.read('a.ts').content, 'original');
});
test('exige confirmar la versión del destino', (t) => {
  const files = setup(t);
  files.write('a.ts', 'local', null, 'b.ts');
  assert.throws(() => files.write('a.ts', 'otro', null, 'b.ts'), { status: 409 });
  files.write('a.ts', 'otro', files.read('b.ts').version, 'b.ts');
  assert.equal(files.read('b.ts').content, 'otro');
});
test('rechaza la copia sobre el original incluso con confirmación', (t) => {
  const files = setup(t);
  assert.throws(() => files.write('a.ts', 'otro', files.read('a.ts').version, 'a.ts'), { status: 403 });
});
test('bloquea nombres protegidos y rutas ambiguas', (t) => {
  const files = setup(t);
  for (const p of ['.env', 'audit/a.md', 'memory.md', '../a', 'x:stream', 'x/../a.ts', 'a.key', 'node_modules/b'])
    assert.throws(() => files.write('a.ts', 'otro', null, p), { status: 403 });
});
test('no crea copias binarias ni demasiado grandes', (t) => {
  const files = setup(t);
  for (const text of ['\0', 'a'.repeat(1025)]) assert.throws(() => files.write('a.ts', text, null, 'b.txt'));
});

test('identifica intent, fase, etapa, unidad y Bolt del archivo abierto', (t) => {
  const root = fs.mkdtempSync(path.resolve('terminal-location-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const intentDir = path.join(root, 'aidlc', 'spaces', 'default', 'intents', '261217-demo');
  const constructionPath =
    'aidlc/spaces/default/intents/261217-demo/construction/u2-beta/code-generation/code-summary.md';
  const inceptionPath = 'aidlc/spaces/default/intents/261217-demo/inception/domain-design/components.md';
  const buildPath = 'aidlc/spaces/default/intents/261217-demo/construction/build-and-test/build-instructions.md';
  for (const relative of [constructionPath, inceptionPath, buildPath]) {
    fs.mkdirSync(path.dirname(path.join(root, relative)), { recursive: true });
    fs.writeFileSync(path.join(root, relative), '# Contenido');
  }
  const graph = {
    bolt_dag: {
      units: [{ name: 'u1-alpha' }, { name: 'u2-beta' }],
      batches: [['u1-alpha'], ['u2-beta']],
    },
  };
  fs.writeFileSync(path.join(intentDir, 'runtime-graph.json'), JSON.stringify(graph));
  fs.writeFileSync(path.join(root, 'notas.md'), 'texto');
  const files = terminalFiles(root, 2048);

  assert.deepEqual(files.read(constructionPath).location, {
    intent: '261217-demo',
    phase: 'construction',
    stage: 'code-generation',
    unit: 'u2-beta',
    bolt: 'Bolt 2',
  });
  assert.deepEqual(files.read(inceptionPath).location, {
    intent: '261217-demo',
    phase: 'inception',
    stage: 'domain-design',
    unit: '',
    bolt: '',
  });
  assert.deepEqual(files.read(buildPath).location, {
    intent: '261217-demo',
    phase: 'construction',
    stage: 'build-and-test',
    unit: '',
    bolt: '',
  });
  assert.equal(files.read('notas.md').location, undefined);

  fs.writeFileSync(path.join(intentDir, 'runtime-graph.json'), '{');
  assert.equal(files.read(constructionPath).location.bolt, '');
});

test('entrega PDF e imágenes de la raíz y rechaza rutas protegidas y PDF falsos', (t) => {
  const root = fs.mkdtempSync(path.join(__dirname, '.terminal-media-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const pdf = Buffer.from('%PDF-1.4\n');
  const image = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  fs.writeFileSync(path.join(root, 'archivo.PDF'), pdf);
  fs.writeFileSync(path.join(root, 'imagen.png'), image);
  fs.writeFileSync(path.join(root, 'otro.pdf'), '<html></html>');
  fs.writeFileSync(path.join(root, 'otro.html'), '<html></html>');
  const files = terminalFiles(root, 1);
  assert.deepEqual(files.preview('archivo.PDF'), { bytes: pdf, mime: 'application/pdf' });
  assert.deepEqual(files.preview('imagen.png'), { bytes: image, mime: 'image/png' });
  assert.throws(() => files.preview('otro.pdf'), { status: 415 });
  assert.throws(() => files.preview('otro.html'), { status: 415 });
  assert.throws(() => files.preview('../archivo.PDF'), { status: 403 });
});
