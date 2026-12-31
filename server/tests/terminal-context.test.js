'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createTerminalContextProvider } = require('../../dist/server/services/terminal-context');

const tempDirs = [];

function makeTree({ intentName = '261230-demo', activeIntent = '261230-demo' } = {}) {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'aidlc-u1-'));
  tempDirs.push(project);
  const root = path.join(project, 'aidlc');
  const intentsDir = path.join(root, 'spaces', 'default', 'intents');
  const intentDir = path.join(intentsDir, intentName);
  fs.mkdirSync(intentDir, { recursive: true });
  fs.writeFileSync(path.join(root, 'active-space'), 'default\n');
  if (activeIntent !== null) fs.writeFileSync(path.join(intentsDir, 'active-intent'), activeIntent + '\n');
  return { project, root, intentsDir, intentDir };
}

function writeState(intentDir, { progress, status } = {}) {
  const progressSection =
    progress === null
      ? ''
      : ['## Stage Progress', progress === undefined ? defaultProgress() : progress].filter(Boolean).join('\n');
  const statusLines = status === undefined ? defaultStatus() : status;
  const statusSection = ['## Current Status', statusLines].filter(Boolean).join('\n');
  fs.writeFileSync(path.join(intentDir, 'aidlc-state.md'), `${progressSection}\n\n${statusSection}\n`);
}

function defaultProgress() {
  return [
    '### INCEPTION PHASE',
    '- [x] requirements-analysis - EXECUTE',
    '- [?] delivery-planning - EXECUTE',
    '- [R] user-stories - EXECUTE',
    '- [?] contract-design - EXECUTE',
    '### CONSTRUCTION PHASE',
    '- [x] functional-design - EXECUTE',
    '- [?] code-generation - EXECUTE',
    '- [-] nfr-design - EXECUTE',
  ].join('\n');
}

function defaultStatus() {
  return ['- **Lifecycle Phase**: CONSTRUCTION', '- **Current Stage**: code-generation', '- **Status**: Running'].join(
    '\n',
  );
}

function provider(tree, overrides = {}) {
  return createTerminalContextProvider({ root: tree.root, projectRoot: tree.project, ...overrides });
}

function writeFile(file, content, mtimeSeconds) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  if (mtimeSeconds !== undefined) fs.utimesSync(file, mtimeSeconds, mtimeSeconds);
}

function rel(tree, file) {
  return path.relative(tree.project, file).split(path.sep).join('/');
}

test.after(() => {
  for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true });
});

test('lee el contexto ok con intent activo, fase, etapa y estado', () => {
  const tree = makeTree();
  writeState(tree.intentDir);
  const result = provider(tree).read();
  assert.equal(result.context.contextState, 'ok');
  assert.equal(result.context.intent, '261230-demo');
  assert.equal(result.context.phase, 'CONSTRUCTION');
  assert.equal(result.context.stage, 'code-generation');
  assert.equal(result.context.status, 'Running');
  assert.equal(result.gateState, 'ok');
  assert.deepEqual(
    result.gates.map((gate) => gate.id),
    ['delivery-planning', 'contract-design', 'code-generation'],
  );
  assert.ok(result.gates.every((gate) => gate.stage === gate.id));
  assert.ok(result.gates.every((gate) => gate.artifactPath === null && gate.artifactExists === false));
});

test('resuelve el intent activo por slug cuando no coincide con el nombre de carpeta', () => {
  const tree = makeTree({ intentName: '261230-herramientas', activeIntent: 'herramientas' });
  writeState(tree.intentDir);
  const result = provider(tree).read();
  assert.equal(result.context.contextState, 'ok');
  assert.equal(result.context.intent, '261230-herramientas');
});

test('sin intent activo devuelve no-intent y gateState manual', () => {
  const missing = makeTree({ activeIntent: null });
  writeState(missing.intentDir);
  const missingResult = provider(missing).read();
  assert.equal(missingResult.context.contextState, 'no-intent');
  assert.equal(missingResult.context.intent, null);
  assert.equal(missingResult.context.phase, null);
  assert.equal(missingResult.gateState, 'manual');
  assert.deepEqual(missingResult.gates, []);

  const blank = makeTree({ activeIntent: '   ' });
  const blankResult = provider(blank).read();
  assert.equal(blankResult.context.contextState, 'no-intent');
  assert.equal(blankResult.context.intent, null);
  assert.equal(blankResult.gateState, 'manual');
});

test('un aidlc-state.md ilegible devuelve unreadable sin lanzar', () => {
  const tree = makeTree();
  const missing = provider(tree).read();
  assert.equal(missing.context.contextState, 'unreadable');
  assert.equal(missing.context.intent, '');
  assert.equal(missing.gateState, 'unreadable');
  assert.deepEqual(missing.gates, []);

  writeState(tree.intentDir);
  const failing = provider(tree, {
    readFile: (file) => {
      if (file.endsWith('aidlc-state.md')) throw new Error('EACCES');
      return fs.readFileSync(file, 'utf8');
    },
  }).read();
  assert.equal(failing.context.contextState, 'unreadable');
  assert.equal(failing.context.intent, '');
  assert.equal(failing.gateState, 'unreadable');
});

test('Stage Progress ausente o no interpretable deja gateState manual con contexto ok', () => {
  const withoutProgress = makeTree();
  writeState(withoutProgress.intentDir, { progress: null });
  const result = provider(withoutProgress).read();
  assert.equal(result.context.contextState, 'ok');
  assert.equal(result.gateState, 'manual');
  assert.deepEqual(result.gates, []);

  const emptyProgress = makeTree();
  writeState(emptyProgress.intentDir, { progress: '### INCEPTION PHASE' });
  const emptyResult = provider(emptyProgress).read();
  assert.equal(emptyResult.context.contextState, 'ok');
  assert.equal(emptyResult.gateState, 'manual');
  assert.deepEqual(emptyResult.gates, []);
});

test('solo las etapas [?] de Stage Progress son Gates y [R] se excluye', () => {
  const tree = makeTree();
  writeState(tree.intentDir, {
    progress: [
      '### INCEPTION PHASE',
      '- [R] requirements-analysis - EXECUTE',
      '- [?] user-stories - EXECUTE',
      '- [ ] refined-mockups - EXECUTE',
      '- [x] domain-design - EXECUTE',
      '- [?] contract-design - EXECUTE',
      '### CONSTRUCTION PHASE',
      '- [?] functional-design - EXECUTE',
    ].join('\n'),
  });
  const result = provider(tree).read();
  assert.equal(result.gateState, 'ok');
  assert.deepEqual(
    result.gates.map((gate) => gate.stage),
    ['user-stories', 'contract-design', 'functional-design'],
  );
});

test('en inception el artefacto es el .md más reciente de la carpeta de la etapa', () => {
  const tree = makeTree();
  writeState(tree.intentDir);
  const folder = path.join(tree.intentDir, 'inception', 'delivery-planning');
  const oldFile = path.join(folder, 'old.md');
  const newFile = path.join(folder, 'new.md');
  writeFile(oldFile, 'viejo', 1000);
  writeFile(newFile, 'nuevo', 2000);
  writeFile(path.join(folder, 'notas.txt'), 'ignorado', 3000);
  const result = provider(tree).read();
  const gate = result.gates.find((item) => item.id === 'delivery-planning');
  assert.equal(gate.artifactPath, rel(tree, newFile));
  assert.equal(gate.artifactExists, true);
});

test('con el mismo mtime el desempate es determinista por ruta', () => {
  const tree = makeTree();
  writeState(tree.intentDir);
  const folder = path.join(tree.intentDir, 'inception', 'delivery-planning');
  const b = path.join(folder, 'b.md');
  const a = path.join(folder, 'a.md');
  writeFile(b, 'b', 1500);
  writeFile(a, 'a', 1500);
  const result = provider(tree).read();
  const gate = result.gates.find((item) => item.id === 'delivery-planning');
  assert.equal(gate.artifactPath, rel(tree, a));
  assert.equal(gate.artifactExists, true);
});

test('en Construction busca entre todas las unidades y gana el .md más reciente', () => {
  const tree = makeTree();
  writeState(tree.intentDir);
  const u1 = path.join(tree.intentDir, 'construction', 'u1-alpha', 'code-generation');
  const u2 = path.join(tree.intentDir, 'construction', 'u2-beta', 'code-generation');
  const oldFile = path.join(u1, 'code-generation-plan.md');
  const newFile = path.join(u2, 'code-generation-plan.md');
  writeFile(oldFile, 'u1', 1000);
  writeFile(newFile, 'u2', 2000);
  const result = provider(tree).read();
  const gate = result.gates.find((item) => item.id === 'code-generation');
  assert.equal(gate.artifactPath, rel(tree, newFile));
  assert.equal(gate.artifactExists, true);
});

test('un Gate sin carpeta o sin .md queda sin artefacto', () => {
  const tree = makeTree();
  writeState(tree.intentDir);
  const folder = path.join(tree.intentDir, 'inception', 'contract-design');
  writeFile(path.join(folder, 'notas.txt'), 'solo texto', 2000);
  const result = provider(tree).read();
  for (const gate of result.gates) {
    assert.equal(gate.artifactPath, null, gate.id);
    assert.equal(gate.artifactExists, false, gate.id);
  }
});

test('confina los artefactos a la raíz del proyecto y descarta symlinks que escapan', () => {
  const tree = makeTree();
  writeState(tree.intentDir);
  const folder = path.join(tree.intentDir, 'inception', 'delivery-planning');
  const file = path.join(folder, 'artifact.md');
  writeFile(file, 'contenido', 2000);
  const escaping = provider(tree, {
    realpath: (target) => (path.resolve(target) === path.resolve(file) ? path.resolve(tree.project, '..') : target),
  }).read();
  const gate = escaping.gates.find((item) => item.id === 'delivery-planning');
  assert.equal(gate.artifactPath, null);
  assert.equal(gate.artifactExists, false);

  const other = makeTree();
  writeState(other.intentDir);
  const outsideRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aidlc-u1-fuera-'));
  tempDirs.push(outsideRoot);
  const outsideIntents = path.join(outsideRoot, 'aidlc', 'spaces', 'default', 'intents');
  fs.mkdirSync(path.join(outsideIntents, '261230-demo'), { recursive: true });
  fs.writeFileSync(path.join(outsideRoot, 'aidlc', 'active-space'), 'default\n');
  fs.writeFileSync(path.join(outsideIntents, 'active-intent'), '261230-demo\n');
  fs.copyFileSync(
    path.join(other.intentDir, 'aidlc-state.md'),
    path.join(outsideIntents, '261230-demo', 'aidlc-state.md'),
  );
  writeFile(path.join(outsideIntents, '261230-demo', 'inception', 'delivery-planning', 'leak.md'), 'x', 2000);
  const outside = createTerminalContextProvider({
    root: path.join(outsideRoot, 'aidlc'),
    projectRoot: other.project,
  }).read();
  assert.equal(outside.context.contextState, 'ok');
  assert.equal(outside.gates.find((item) => item.id === 'delivery-planning').artifactPath, null);
  assert.equal(outside.gates.find((item) => item.id === 'delivery-planning').artifactExists, false);
});

test('descarta slugs de etapa con escape de ruta', () => {
  const tree = makeTree();
  writeState(tree.intentDir, {
    progress: ['### INCEPTION PHASE', '- [?] ../../../../fuera - EXECUTE'].join('\n'),
  });
  const result = provider(tree).read();
  assert.equal(result.gateState, 'ok');
  assert.equal(result.gates.length, 1);
  assert.equal(result.gates[0].artifactPath, null);
  assert.equal(result.gates[0].artifactExists, false);
});

test('la lectura no modifica ni crea archivos en el árbol del intent', () => {
  const tree = makeTree();
  writeState(tree.intentDir);
  const folder = path.join(tree.intentDir, 'inception', 'delivery-planning');
  const file = path.join(folder, 'artifact.md');
  writeFile(file, 'contenido', 2000);
  const before = snapshot(tree.project);
  provider(tree).read();
  assert.deepEqual(snapshot(tree.project), before);
});

function snapshot(dir) {
  const entries = [];
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      const st = fs.statSync(full);
      entries.push([path.relative(dir, full), entry.isDirectory(), Math.round(st.mtimeMs), st.size]);
      if (entry.isDirectory()) walk(full);
    }
  };
  walk(dir);
  return entries.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
}
