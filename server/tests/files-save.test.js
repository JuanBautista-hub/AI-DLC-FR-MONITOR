'use strict';
// Regresión de guardado del visor en el servidor: escribe el contenido nuevo,
// conserva la copia de seguridad, detecta versiones obsoletas y rechaza el
// guardado sin token. No ejercita `GET /api/file`: la lectura se cubre a nivel
// de contrato de cliente en `src/app/intents/services/viewer-data.service.spec.ts`.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { config } = require('../../dist/server/infra/config');
const { saveFile } = require('../../dist/server/services/files');

function request(body, token) {
  const chunks = [Buffer.from(JSON.stringify(body))];
  return {
    headers: { host: `127.0.0.1:${config.port}`, 'x-viewer-token': token },
    on(event, handler) {
      if (event === 'data') queueMicrotask(() => chunks.forEach(handler));
      if (event === 'end') queueMicrotask(() => queueMicrotask(() => handler()));
      return this;
    },
    destroy() {},
  };
}

function response() {
  const state = { status: 0, headers: {}, body: '' };
  return {
    state,
    writeHead(status, headers) {
      state.status = status;
      state.headers = headers || {};
    },
    end(body = '') {
      state.body = String(body);
    },
  };
}

function url(relative) {
  return new URL(`http://localhost/api/file?path=${encodeURIComponent(relative)}`);
}

test('guarda un documento editable y conserva una copia de seguridad', async (t) => {
  const originalRoot = config.root;
  const originalBackup = config.backupDir;
  const root = fs.mkdtempSync(path.join(__dirname, '.aidlc-files-'));
  config.root = root;
  config.backupDir = path.join(root, 'backups');
  t.after(() => {
    config.root = originalRoot;
    config.backupDir = originalBackup;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const relative = 'espacio/nota.md';
  const full = path.join(root, relative);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, 'original', 'utf8');
  const baseMtime = fs.statSync(full).mtimeMs;

  const res = response();
  await saveFile(request({ content: 'nuevo contenido', baseMtime }, config.token), res, url(relative));

  assert.equal(res.state.status, 200);
  assert.equal(JSON.parse(res.state.body).ok, true);
  assert.equal(fs.readFileSync(full, 'utf8'), 'nuevo contenido');
  const backups = fs.readdirSync(config.backupDir);
  assert.equal(backups.length, 1);
  assert.equal(fs.readFileSync(path.join(config.backupDir, backups[0]), 'utf8'), 'original');
});

test('rechaza el guardado cuando el archivo cambió en disco', async (t) => {
  const originalRoot = config.root;
  const originalBackup = config.backupDir;
  const root = fs.mkdtempSync(path.join(__dirname, '.aidlc-files-'));
  config.root = root;
  config.backupDir = path.join(root, 'backups');
  t.after(() => {
    config.root = originalRoot;
    config.backupDir = originalBackup;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const relative = 'espacio/nota.md';
  const full = path.join(root, relative);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, 'original', 'utf8');

  const res = response();
  await saveFile(request({ content: 'otro', baseMtime: 1 }, config.token), res, url(relative));

  assert.equal(res.state.status, 409);
  assert.equal(fs.readFileSync(full, 'utf8'), 'original');
});

test('rechaza el guardado sin el token del visor', async (t) => {
  const originalRoot = config.root;
  const root = fs.mkdtempSync(path.join(__dirname, '.aidlc-files-'));
  config.root = root;
  t.after(() => {
    config.root = originalRoot;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const relative = 'espacio/nota.md';
  const full = path.join(root, relative);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, 'original', 'utf8');

  const res = response();
  await saveFile(
    request({ content: 'otro', baseMtime: fs.statSync(full).mtimeMs }, 'token-invalido'),
    res,
    url(relative),
  );

  assert.equal(res.state.status, 403);
  assert.equal(fs.readFileSync(full, 'utf8'), 'original');
});

test('protege memory.md, aidlc-state.md y audit/ sin cambiar sus bytes', async (t) => {
  const originalRoot = config.root;
  const root = fs.mkdtempSync(path.join(__dirname, '.aidlc-files-'));
  config.root = root;
  t.after(() => {
    config.root = originalRoot;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const original = Buffer.from('\uFEFF# Original\r\n');
  for (const relative of ['demo/memory.md', 'demo/aidlc-state.md', 'demo/audit/registro.md']) {
    const full = path.join(root, relative);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, original);
    const res = response();
    await saveFile(
      request({ content: 'otro', baseMtime: fs.statSync(full).mtimeMs }, config.token),
      res,
      url(relative),
    );
    assert.equal(res.state.status, 403);
    assert.deepEqual(fs.readFileSync(full), original);
  }
});
