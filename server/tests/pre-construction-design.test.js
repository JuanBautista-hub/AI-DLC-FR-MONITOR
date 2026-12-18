'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { config } = require('../../dist/server/infra/config');
const design = require('../../dist/server/services/pre-construction-design');
const reminders = require('../../dist/server/services/pre-construction-reminders');

const originalRoot = config.root;
const originalProjectRoot = config.projectRoot;
const tempDirs = [];

function setupWorkspace(intent = '261217-design-test') {
  const base = fs.mkdtempSync(path.join(__dirname, '.tmp-preconstruction-'));
  tempDirs.push(base);
  const root = path.join(base, 'aidlc');
  const record = path.join(root, 'spaces', 'default', 'intents', intent);
  const artifactsDir = path.join(record, 'inception', 'pre-construction');
  fs.mkdirSync(artifactsDir, { recursive: true });
  config.root = root;
  config.projectRoot = base;
  return { base, root, record, intent, artifactsDir };
}

function memoryStore() {
  const data = {};
  return {
    data,
    getJSON(key, fallback) {
      return Object.prototype.hasOwnProperty.call(data, key) ? JSON.parse(JSON.stringify(data[key])) : fallback;
    },
    setJSON(key, value) {
      data[key] = JSON.parse(JSON.stringify(value));
    },
  };
}

function snapshotTree(dir) {
  const entries = [];
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      const rel = path.relative(dir, full).split(path.sep).join('/');
      if (entry.isDirectory()) {
        entries.push(`${rel}/`);
        walk(full);
      } else {
        entries.push(`${rel}:${fs.readFileSync(full, 'utf8')}`);
      }
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return entries.sort();
}

test.after(() => {
  config.root = originalRoot;
  config.projectRoot = originalProjectRoot;
  for (const dir of tempDirs) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      /* limpieza best-effort */
    }
  }
});

test('BR4.3: lee database-schema.md y ui-mockups.md del intent seleccionado', () => {
  const ws = setupWorkspace();
  fs.writeFileSync(path.join(ws.artifactsDir, 'database-schema.md'), '# ERD\n', 'utf8');
  fs.writeFileSync(path.join(ws.artifactsDir, 'ui-mockups.md'), '# Mockups\n', 'utf8');

  const result = design.listDesignArtifacts(ws.intent);
  assert.equal(result.intent, ws.intent);
  assert.deepEqual(result.database, {
    path: 'inception/pre-construction/database-schema.md',
    kind: 'database-schema',
    exists: true,
    content: '# ERD\n',
  });
  assert.deepEqual(result.uiMockups, {
    path: 'inception/pre-construction/ui-mockups.md',
    kind: 'ui-mockups',
    exists: true,
    content: '# Mockups\n',
  });
});

test('BR4.3: ausencia de artefactos devuelve exists false y content null', () => {
  const ws = setupWorkspace();
  fs.writeFileSync(path.join(ws.artifactsDir, 'ui-mockups.md'), '# Mockups\n', 'utf8');
  const result = design.listDesignArtifacts(ws.intent);
  assert.equal(result.database.exists, false);
  assert.equal(result.database.content, null);
  assert.equal(result.uiMockups.exists, true);
  assert.equal(result.uiMockups.content, '# Mockups\n');

  fs.rmSync(path.join(ws.artifactsDir, 'ui-mockups.md'));
  const empty = design.listDesignArtifacts(ws.intent);
  assert.equal(empty.database.exists, false);
  assert.equal(empty.uiMockups.exists, false);
});

test('BR4.3: un artefacto ilegible no rompe la lectura del otro', () => {
  const ws = setupWorkspace();
  fs.mkdirSync(path.join(ws.artifactsDir, 'database-schema.md'));
  fs.writeFileSync(path.join(ws.artifactsDir, 'ui-mockups.md'), '# Mockups\n', 'utf8');

  const result = design.listDesignArtifacts(ws.intent);
  assert.equal(result.database.exists, false);
  assert.equal(result.database.content, null);
  assert.equal(result.uiMockups.exists, true);
  assert.equal(result.uiMockups.content, '# Mockups\n');
});

test('BR4.3: readDesignArtifact devuelve el artefacto pedido y rechaza tipos desconocidos', () => {
  const ws = setupWorkspace();
  fs.writeFileSync(path.join(ws.artifactsDir, 'database-schema.md'), '# ERD\n', 'utf8');
  const artifact = design.readDesignArtifact(ws.intent, 'database-schema');
  assert.equal(artifact.kind, 'database-schema');
  assert.equal(artifact.exists, true);
  assert.equal(artifact.content, '# ERD\n');
  assert.throws(
    () => design.readDesignArtifact(ws.intent, 'otro'),
    (error) => error.status === 400,
  );
});

test('BR4.3: resolveArtifactPath rechaza rutas fuera de la carpeta canónica', () => {
  const ws = setupWorkspace();
  const valid = design.resolveArtifactPath(ws.intent, 'database-schema.md');
  assert.equal(valid, path.join(ws.artifactsDir, 'database-schema.md'));

  for (const fileName of [
    '../memory.md',
    '../../aidlc-state.md',
    'sub/database-schema.md',
    '..\\..\\memory.md',
    path.join(ws.base, 'fuera.md'),
    '.oculto.md',
    '',
  ]) {
    assert.throws(
      () => design.resolveArtifactPath(ws.intent, fileName),
      (error) => error.status === 400,
      `Debió rechazar la ruta ${fileName}`,
    );
  }
});

test('BR4.3: rechaza symlinks dentro de la carpeta canónica', () => {
  const ws = setupWorkspace();
  const outside = path.join(ws.base, 'outside');
  fs.mkdirSync(outside, { recursive: true });
  fs.writeFileSync(path.join(outside, 'database-schema.md'), 'secreto', 'utf8');
  fs.rmSync(ws.artifactsDir, { recursive: true, force: true });
  fs.symlinkSync(outside, ws.artifactsDir, process.platform === 'win32' ? 'junction' : 'dir');

  assert.throws(
    () => design.listDesignArtifacts(ws.intent),
    (error) => error.status === 400,
  );
  assert.throws(
    () => design.resolveArtifactPath(ws.intent, 'database-schema.md'),
    (error) => error.status === 400,
  );
});

test('BR4.3: un intent inexistente devuelve null sin lanzar', () => {
  setupWorkspace();
  assert.equal(design.listDesignArtifacts('no-existe'), null);
  assert.equal(design.resolveArtifactPath('no-existe', 'database-schema.md'), null);
  assert.equal(design.readDesignArtifact('no-existe', 'database-schema'), null);
});

test('BR4.3: las lecturas no modifican el árbol aidlc del intent', () => {
  const ws = setupWorkspace();
  fs.writeFileSync(path.join(ws.record, 'memory.md'), 'memoria', 'utf8');
  fs.writeFileSync(path.join(ws.record, 'aidlc-state.md'), 'estado', 'utf8');
  fs.mkdirSync(path.join(ws.record, 'audit'), { recursive: true });
  fs.writeFileSync(path.join(ws.record, 'audit', 'shard.md'), 'auditoría', 'utf8');
  fs.writeFileSync(path.join(ws.artifactsDir, 'ui-mockups.md'), '# Mockups\n', 'utf8');
  const before = snapshotTree(ws.record);

  design.listDesignArtifacts(ws.intent);
  design.readDesignArtifact(ws.intent, 'ui-mockups');
  design.resolveArtifactPath(ws.intent, 'database-schema.md');

  const after = snapshotTree(ws.record);
  assert.deepEqual(after, before);
});

test('BR2.1 y BR2.2: la aparición y desaparición del archivo disparan transiciones y eventos', () => {
  const ws = setupWorkspace();
  const store = memoryStore();
  const events = [];
  const service = reminders.createPreConstructionReminders({ store, design });
  service.subscribe((change) => events.push(change));

  const initial = service.getState(ws.intent);
  assert.equal(initial.configuration.database.status, 'pending');
  service.getArtifacts(ws.intent);
  service.checkArtifacts(ws.intent);
  assert.equal(events.length, 0);

  fs.writeFileSync(path.join(ws.artifactsDir, 'database-schema.md'), '# ERD\n', 'utf8');
  service.checkArtifacts(ws.intent);
  assert.ok(events.some((event) => event.artifacts === true && event.intent === ws.intent));
  assert.ok(events.some((event) => event.reminders === true && event.intent === ws.intent));
  const drafted = service.getState(ws.intent);
  assert.equal(drafted.configuration.database.status, 'drafted');

  fs.rmSync(path.join(ws.artifactsDir, 'database-schema.md'));
  service.checkArtifacts(ws.intent);
  const reverted = service.getState(ws.intent);
  assert.equal(reverted.configuration.database.status, 'pending');
});
