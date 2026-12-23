'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');
const { config } = require('../../dist/server/infra/config');
const db = require('../../dist/server/infra/db');
const watcher = require('../../dist/server/services/watcher');
const { handle } = require('../../dist/server/routes/routes');

function request(url, method = 'GET', body = '', headers = {}) {
  const req = Readable.from(body ? [Buffer.from(body)] : []);
  req.url = url;
  req.method = method;
  req.headers = { host: `localhost:${config.port}`, 'x-viewer-token': config.token, ...headers };
  const res = Object.assign({
    headersSent: false,
    writeHead(status, headers) {
      this.statusCode = status;
      this.headers = headers;
      this.headersSent = true;
    },
    end(payload) {
      this.body = payload;
    },
  });
  return handle(req, res).then(() => res);
}

function workspace() {
  const root = fs.mkdtempSync(path.join(__dirname, '.ws-routes-'));
  fs.writeFileSync(path.join(root, 'active-space'), 'default', 'utf8');
  fs.writeFileSync(path.join(root, 'nota.md'), 'contenido', 'utf8');
  const intent = path.join(root, 'spaces', 'default', 'intents', '261201-demo');
  fs.mkdirSync(path.join(intent, 'ideation', 'intent-capture'), { recursive: true });
  fs.writeFileSync(path.join(intent, 'ideation', 'intent-capture', 'nota.md'), '# Nota', 'utf8');
  fs.mkdirSync(path.join(intent, 'audit'), { recursive: true });
  fs.writeFileSync(path.join(intent, 'aidlc-state.md'), '## Phase Progress\n- **ideation**: Active\n', 'utf8');
  return root;
}

test('las rutas de espacio sirven overview, listado, archivos, etapa e intent', async (t) => {
  const originalRoot = config.root;
  const originalProject = config.projectRoot;
  const root = workspace();
  config.root = root;
  config.projectRoot = root;
  t.after(() => {
    config.root = originalRoot;
    config.projectRoot = originalProject;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const overview = await request('/api/overview');
  assert.equal(overview.statusCode, 200);
  assert.equal(JSON.parse(overview.body).exists, true);

  const ls = await request('/api/ls?path=');
  assert.equal(ls.statusCode, 200);
  assert.ok(JSON.parse(ls.body).items.length >= 1);

  const file = await request(`/api/file?path=${encodeURIComponent('nota.md')}`);
  assert.equal(file.statusCode, 200);
  assert.equal(JSON.parse(file.body).content, 'contenido');

  const invalid = await request('/api/file?path=' + encodeURIComponent('no-existe.md'));
  assert.equal(invalid.statusCode, 400);

  const stage = await request(`/api/stage?intent=261201-demo&phase=ideation&stage=intent-capture`);
  assert.equal(stage.statusCode, 200);
  assert.equal(JSON.parse(stage.body).files.length, 1);

  const intent = await request('/api/intent?name=261201-demo');
  assert.equal(intent.statusCode, 200);
  assert.equal(JSON.parse(intent.body).slug, 'demo');

  const project = await request('/api/project');
  assert.equal(project.statusCode, 200);
});

function installMemoryWorkspaces(t) {
  const originalList = db.listWorkspaces;
  const originalSave = db.saveWorkspace;
  const originalSetJSON = db.setJSON;
  const rows = [];
  db.listWorkspaces = () => rows.map((row) => ({ ...row }));
  db.setJSON = () => {};
  db.saveWorkspace = (workspace) => {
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
  };
  t.after(() => {
    db.listWorkspaces = originalList;
    db.saveWorkspace = originalSave;
    db.setJSON = originalSetJSON;
  });
  return rows;
}

test('lista workspaces desde la base de datos y activa otro proyecto', async (t) => {
  const originalRoot = config.root;
  const originalProject = config.projectRoot;
  const base = fs.mkdtempSync(path.join(__dirname, '.ws-list-'));
  const projectA = path.join(base, 'alpha');
  const projectB = path.join(base, 'beta');
  fs.mkdirSync(path.join(projectA, 'aidlc', 'spaces', 'default'), { recursive: true });
  fs.mkdirSync(path.join(projectB, 'aidlc', 'spaces', 'default'), { recursive: true });
  config.root = path.join(projectA, 'aidlc');
  config.projectRoot = projectA;
  const rows = installMemoryWorkspaces(t);
  t.after(() => {
    watcher.stop();
    config.root = originalRoot;
    config.projectRoot = originalProject;
    fs.rmSync(base, { recursive: true, force: true });
  });

  const forbidden = await request('/api/workspaces', 'GET', '', { host: 'example.invalid' });
  assert.equal(forbidden.statusCode, 403);
  assert.match(forbidden.headers['Content-Type'], /application\/problem\+json/);

  const listed = await request('/api/workspaces');
  assert.equal(listed.statusCode, 200);
  const body = JSON.parse(listed.body);
  assert.equal(body.active.path, projectA);
  assert.equal(body.active.current, true);
  assert.equal(body.workspaces.length, 1);
  assert.equal(body.space, 'default');

  const invalidSpace = await request('/api/workspaces?space=../otro');
  assert.equal(invalidSpace.statusCode, 400);

  const denied = await request('/api/workspaces/activate', 'POST', JSON.stringify({ path: projectB }), {
    'x-viewer-token': 'malo',
  });
  assert.equal(denied.statusCode, 403);
  assert.match(denied.headers['Content-Type'], /application\/problem\+json/);

  const malformed = await request('/api/workspaces/activate', 'POST', '{');
  assert.equal(malformed.statusCode, 400);
  assert.equal(JSON.parse(malformed.body).detail, 'JSON inválido');

  const missing = await request('/api/workspaces/activate', 'POST', JSON.stringify({ path: path.join(base, 'nope') }));
  assert.equal(missing.statusCode, 400);
  assert.equal(JSON.parse(missing.body).status, 400);

  const activated = await request('/api/workspaces/activate', 'POST', JSON.stringify({ path: projectB }));
  assert.equal(activated.statusCode, 200);
  const result = JSON.parse(activated.body);
  assert.equal(result.ok, true);
  assert.equal(result.project, projectB);
  assert.equal(result.root, path.join(projectB, 'aidlc'));
  assert.equal(result.active.path, projectB);
  assert.equal(result.active.current, true);
  assert.equal(result.workspaces.length, 2);
  assert.equal(rows.length, 2);

  const after = JSON.parse((await request('/api/workspaces')).body);
  assert.equal(after.active.name, 'beta');
  assert.equal(after.workspaces.find((item) => item.path === projectA).current, false);
});

test('GET /api/workspaces responde sin activo cuando no hay proyecto seleccionado', async (t) => {
  const originalRoot = config.root;
  const originalProject = config.projectRoot;
  const base = fs.mkdtempSync(path.join(__dirname, '.ws-empty-'));
  const missing = path.join(base, 'sin-proyecto');
  config.root = path.join(missing, 'aidlc');
  config.projectRoot = missing;
  installMemoryWorkspaces(t);
  t.after(() => {
    config.root = originalRoot;
    config.projectRoot = originalProject;
    fs.rmSync(base, { recursive: true, force: true });
  });

  const response = await request('/api/workspaces');
  assert.equal(response.statusCode, 200);
  const body = JSON.parse(response.body);
  assert.equal(body.active, null);
  assert.equal(body.project, null);
  assert.equal(body.root, null);
  assert.equal(body.space, 'default');
  assert.deepEqual(body.workspaces, []);
});

test('la ruta de raíz rechaza un token inválido', async (t) => {
  const originalRoot = config.root;
  const root = workspace();
  config.root = root;
  t.after(() => {
    config.root = originalRoot;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const req = Readable.from([Buffer.from('{}')]);
  req.url = '/api/root';
  req.method = 'POST';
  req.headers = { host: `localhost:${config.port}`, 'x-viewer-token': 'malo' };
  const res = {
    headersSent: false,
    writeHead(s, h) {
      this.statusCode = s;
      this.headers = h;
    },
    end(b) {
      this.body = b;
    },
  };
  await handle(req, res);
  assert.equal(res.statusCode, 403);
});
