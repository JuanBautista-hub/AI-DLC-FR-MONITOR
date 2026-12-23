'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { browseData, createProjectService } = require('../../dist/server/services/project');
const { config } = require('../../dist/server/infra/config');

test('explora la raíz de proyecto activa y devuelve carpetas navegables', () => {
  const listing = browseData(config.projectRoot);
  assert.equal(listing.path, config.projectRoot);
  assert.ok(Array.isArray(listing.dirs));
  assert.ok(listing.dirs.every((dir) => typeof dir.path === 'string' && typeof dir.name === 'string'));
});

test('rechaza rutas que no existen', () => {
  assert.throws(() => browseData('Z:/ruta-que-no-existe-para-test'), /no existe/i);
});

function memoryWorkspaces() {
  let rows = [];
  return {
    listWorkspaces() {
      return rows.map((row) => ({ ...row }));
    },
    saveWorkspace(workspace) {
      const now = workspace.lastOpenedAt || new Date().toISOString();
      const index = rows.findIndex((row) => row.path === workspace.path);
      if (index >= 0) {
        rows[index] = { ...rows[index], root: workspace.root, name: workspace.name, lastOpenedAt: now };
      } else {
        rows.push({
          path: workspace.path,
          root: workspace.root,
          name: workspace.name,
          createdAt: workspace.createdAt || now,
          lastOpenedAt: now,
        });
      }
    },
  };
}

test('registra el workspace activo en la base de datos y lo marca como actual', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aidlc-project-ws-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'aidlc'));
  const saved = [];
  const workspaces = memoryWorkspaces();
  const service = createProjectService({
    config: { root: path.join(dir, 'aidlc'), projectRoot: dir, layers: [] },
    filesystem: {
      readText: () => null,
      isDir: (file) => fs.existsSync(file) && fs.statSync(file).isDirectory(),
      listDir: (file) => (fs.existsSync(file) ? fs.readdirSync(file, { withFileTypes: true }) : []),
      expandPath: (value) => (value ? path.resolve(value) : dir),
    },
    settings: { getJSON: () => null, setJSON: (key, value) => saved.push({ key, value }) },
    workspaces,
    spaceDir: () => ({ space: 'default', dir: path.join(dir, 'aidlc', 'spaces', 'default') }),
    restartWatcher: () => {},
  });

  const first = service.listWorkspaces();
  assert.equal(first.length, 1);
  assert.equal(first[0].path, dir);
  assert.equal(first[0].name, path.basename(dir));
  assert.equal(first[0].root, path.join(dir, 'aidlc'));
  assert.equal(first[0].current, true);
  assert.equal(service.listWorkspaces().length, 1);
});

test('sin un proyecto válido no registra rutas implícitas y deja los workspaces sin activo', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aidlc-project-empty-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const missing = path.join(dir, 'sin-proyecto');
  const workspaces = memoryWorkspaces();
  workspaces.saveWorkspace({ path: 'C:/existente', root: 'C:/existente/aidlc', name: 'existente' });
  const originalSave = workspaces.saveWorkspace;
  let saves = 0;
  workspaces.saveWorkspace = (workspace) => {
    saves += 1;
    originalSave(workspace);
  };
  const service = createProjectService({
    config: { root: path.join(missing, 'aidlc'), projectRoot: missing, layers: [] },
    filesystem: {
      readText: () => null,
      isDir: (file) => fs.existsSync(file) && fs.statSync(file).isDirectory(),
      listDir: () => [],
      expandPath: (value) => path.resolve(value),
    },
    settings: { getJSON: () => null, setJSON: () => {} },
    workspaces,
    spaceDir: () => ({ space: 'default', dir: path.join(dir, 'spaces', 'default') }),
    restartWatcher: () => {},
  });

  const list = service.listWorkspaces();
  assert.equal(saves, 0);
  assert.equal(list.length, 1);
  assert.equal(list[0].path, 'C:/existente');
  assert.equal(list[0].current, false);
});

test('cambia de workspace, guarda el estado y lo registra en la base de datos', (t) => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'aidlc-project-switch-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const projectA = path.join(base, 'alpha');
  const projectB = path.join(base, 'beta');
  const gammaRoot = path.join(base, 'gamma', 'aidlc');
  fs.mkdirSync(path.join(projectA, 'aidlc'), { recursive: true });
  fs.mkdirSync(path.join(projectB, 'aidlc'), { recursive: true });
  fs.mkdirSync(path.join(gammaRoot, 'spaces'), { recursive: true });

  const configState = { root: path.join(projectA, 'aidlc'), projectRoot: projectA, layers: [] };
  const saved = [];
  let restarts = 0;
  const workspaces = memoryWorkspaces();
  const service = createProjectService({
    config: configState,
    filesystem: {
      readText: () => null,
      isDir: (file) => fs.existsSync(file) && fs.statSync(file).isDirectory(),
      listDir: (file) => (fs.existsSync(file) ? fs.readdirSync(file, { withFileTypes: true }) : []),
      expandPath: (value) => path.resolve(value),
    },
    settings: { getJSON: () => null, setJSON: (key, value) => saved.push({ key, value }) },
    workspaces,
    spaceDir: () => ({ space: 'default', dir: path.join(configState.root, 'spaces', 'default') }),
    restartWatcher: () => {
      restarts += 1;
    },
  });

  assert.equal(service.listWorkspaces().length, 1);
  const switched = service.applyProjectRoot(projectB);
  assert.equal(switched.ok, true);
  assert.equal(switched.project, projectB);
  assert.equal(switched.root, path.join(projectB, 'aidlc'));
  assert.equal(configState.projectRoot, projectB);
  assert.equal(saved.length, 1);
  assert.deepEqual(saved[0], {
    key: 'project.state',
    value: { projectRoot: projectB, root: path.join(projectB, 'aidlc') },
  });
  assert.equal(restarts, 1);

  const list = service.listWorkspaces();
  assert.equal(list.length, 2);
  assert.equal(list.find((item) => item.current).path, projectB);
  assert.equal(list.find((item) => item.path === projectA).current, false);

  const withSpaces = service.applyProjectRoot(gammaRoot);
  assert.equal(withSpaces.project, path.dirname(gammaRoot));
  assert.equal(withSpaces.root, gammaRoot);
  assert.equal(service.listWorkspaces().find((item) => item.current).name, 'gamma');
});

test('rechaza rutas vacías, inexistentes o sin AI-DLC', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aidlc-project-invalid-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const service = createProjectService({
    config: { root: path.join(dir, 'aidlc'), projectRoot: dir, layers: [] },
    filesystem: {
      readText: () => null,
      isDir: (file) => fs.existsSync(file) && fs.statSync(file).isDirectory(),
      listDir: () => [],
      expandPath: (value) => path.resolve(value),
    },
    settings: { getJSON: () => null, setJSON: () => {} },
    workspaces: memoryWorkspaces(),
    spaceDir: () => ({ space: 'default', dir: dir }),
    restartWatcher: () => {},
  });

  assert.throws(() => service.applyProjectRoot(''), { status: 400, message: /ruta requerida/ });
  assert.throws(() => service.applyProjectRoot(path.join(dir, 'no-existe')), {
    status: 400,
    message: /no existe/,
  });
  assert.throws(() => service.applyProjectRoot(dir), { status: 400, message: /no contiene aidlc/ });
});
