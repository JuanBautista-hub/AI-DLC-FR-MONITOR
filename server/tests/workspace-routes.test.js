'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');
const { config } = require('../../dist/server/infra/config');
const { handle } = require('../../dist/server/routes/routes');

function request(url, method = 'GET', body = '') {
  const req = Readable.from(body ? [Buffer.from(body)] : []);
  req.url = url;
  req.method = method;
  req.headers = { host: `localhost:${config.port}`, 'x-viewer-token': config.token };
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
