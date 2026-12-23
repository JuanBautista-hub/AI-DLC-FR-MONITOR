'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { after, before, test } = require('node:test');

const { config } = require('../../dist/server/infra/config');
const { listCodekb, readCodekbFile, parseRunMeta } = require('../../dist/server/services/codekb');

let root;
let originalRoot;
let originalProjectRoot;

before(() => {
  originalRoot = config.root;
  originalProjectRoot = config.projectRoot;
  root = fs.mkdtempSync(path.join(__dirname, '.tmp-codekb-'));
  config.root = root;
  config.projectRoot = path.join(root, 'alpha');
  fs.mkdirSync(path.join(root, 'spaces', 'default', 'codekb', 'alpha', 'notes'), { recursive: true });
  fs.mkdirSync(path.join(root, 'spaces', 'default', 'codekb', 'beta'), { recursive: true });

  fs.writeFileSync(
    path.join(root, 'spaces', 'default', 'codekb', 'alpha', 'business-overview.md'),
    '# Business Overview - Alpha\n\n## Propósito\n\nResumen del negocio.\n',
  );
  fs.writeFileSync(
    path.join(root, 'spaces', 'default', 'codekb', 'alpha', 'notes', 'custom-guide.md'),
    '# Guía propia\n\n## Detalle\n\nContenido dinámico.\n',
  );
  fs.writeFileSync(
    path.join(root, 'spaces', 'default', 'codekb', 'alpha', 'reverse-engineering-timestamp.md'),
    [
      '# Reverse Engineering Timestamp',
      '## Run Record',
      '- Date: 2026-12-19',
      '- Commit: 1aeef5df0b428f2be008e7c24b2efd230ae7106e',
      '',
      '## Scope of Analysis',
      '```yaml',
      'scope_version: 1',
      'kind: partial',
      'intent: cierre-autocobro-ticket',
      'analyzed:',
      '  paths:',
      '    - src/a.ts',
      '    - src/b.ts',
      '  components:',
      '    - api/autocobro',
      'shallow:',
      '  paths:',
      '    - src/',
      '    - docs/',
      '```',
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(root, 'spaces', 'default', 'codekb', 'beta', 'architecture.md'),
    '# Architecture - Beta\n\n## Resumen\n\nOtro proyecto.\n',
  );
  fs.writeFileSync(path.join(root, 'spaces', 'default', 'codekb', 'beta', 'ignored.txt'), 'no es markdown');
});

after(() => {
  config.root = originalRoot;
  config.projectRoot = originalProjectRoot;
  fs.rmSync(root, { recursive: true, force: true });
});

test('descubre proyectos y documentos dinámicamente aunque cambien nombres y estructura', () => {
  const index = listCodekb();

  assert.equal(index.space, 'default');
  assert.equal(index.activeProject, 'alpha');
  assert.deepEqual(
    index.projects.map((project) => project.id),
    ['alpha', 'beta'],
  );

  const alpha = index.projects[0];
  assert.deepEqual(
    alpha.documents.map((doc) => doc.path),
    ['business-overview.md', 'reverse-engineering-timestamp.md', 'notes/custom-guide.md'],
  );
  assert.equal(alpha.documents[0].title, 'Business Overview - Alpha');
  assert.equal(alpha.documents[0].categoryLabel, 'Visión');
  assert.equal(alpha.documents[1].title, 'Reverse Engineering Timestamp');
  assert.equal(alpha.documents[1].categoryLabel, 'Actividad');
  assert.equal(alpha.documents[2].title, 'Guía propia');
  assert.equal(alpha.documents[2].categoryLabel, 'Otros documentos');
  assert.ok(alpha.documents[0].headings.some((heading) => heading.id === 'proposito'));

  assert.ok(alpha.run);
  assert.equal(alpha.run.date, '2026-12-19');
  assert.equal(alpha.run.shortCommit, '1aeef5d');
  assert.equal(alpha.run.scopeKind, 'partial');
  assert.equal(alpha.run.intent, 'cierre-autocobro-ticket');
  assert.equal(alpha.run.analyzedPaths, 2);
  assert.equal(alpha.run.shallowPaths, 2);
  assert.equal(alpha.run.sourcePath, 'reverse-engineering-timestamp.md');

  const beta = index.projects[1];
  assert.deepEqual(
    beta.documents.map((doc) => doc.path),
    ['architecture.md'],
  );
  assert.equal(beta.run, null);
});

test('lee un documento del CodeKB con metadatos y rechaza rutas no válidas', () => {
  const ok = readCodekbFile('alpha', 'notes/custom-guide.md');
  assert.equal(ok.ok, true);
  assert.match(ok.file.content, /Contenido dinámico/);
  assert.equal(ok.file.title, 'Guía propia');
  assert.ok(ok.file.headings.some((heading) => heading.id === 'detalle'));

  assert.equal(readCodekbFile('alpha', '../beta/architecture.md').ok, false);
  assert.equal(readCodekbFile('alpha', 'ignored.txt').ok, false);
  assert.equal(readCodekbFile('../alpha', 'business-overview.md').ok, false);
  assert.equal(readCodekbFile('alpha', 'no-existe.md').status, 404);
});

test('expone /api/codekb y responde como problema RFC 9457 en rutas inválidas', async () => {
  const { handle } = require('../../dist/server/routes/routes');
  const request = async (url) => {
    const response = { status: 0, headers: {}, body: '' };
    const res = {
      writeHead(status, headers) {
        response.status = status;
        response.headers = headers || {};
      },
      end(body = '') {
        response.body = String(body);
      },
    };
    await handle({ url, method: 'GET', headers: { host: `127.0.0.1:${config.port}` } }, res);
    return response;
  };

  const index = await request('/api/codekb');
  assert.equal(index.status, 200);
  const body = JSON.parse(index.body);
  assert.equal(body.activeProject, 'alpha');
  assert.equal(body.projects.length, 2);

  const bad = await request('/api/codekb/file?project=alpha&path=..%2Fbeta%2Farchitecture.md');
  assert.equal(bad.status, 400);
  assert.match(bad.headers['Content-Type'], /^application\/problem\+json/);
  assert.equal(JSON.parse(bad.body).status, 400);
});

test('parseRunMeta tolera documentos sin Run Record o sin scope', () => {
  assert.equal(parseRunMeta('# Nota\n\nSin run.'), null);
  const run = parseRunMeta('# Timestamp\n## Run Record\n- Date: 2026-01-02\n- Commit: abcdef1234567\n');
  assert.equal(run.date, '2026-01-02');
  assert.equal(run.commit, 'abcdef1234567');
  assert.equal(run.analyzedPaths, 0);
});
