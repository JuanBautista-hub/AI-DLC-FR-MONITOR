'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../../dist/server/infra/config');
const { serveRaw } = require('../../dist/server/services/files');

function makeRes() {
  return {
    status: 0,
    headers: {},
    body: '',
    writeHead(status, headers) {
      this.status = status;
      this.headers = headers;
    },
    end(payload) {
      this.body = payload;
    },
  };
}

test('serveRaw entrega un archivo permitido con cabeceras seguras', (t) => {
  const originalRoot = config.root;
  const root = fs.mkdtempSync(path.join(__dirname, '.raw-'));
  fs.writeFileSync(path.join(root, 'nota.html'), '<p>hola</p>', 'utf8');
  config.root = root;
  t.after(() => {
    config.root = originalRoot;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const res = makeRes();
  serveRaw({ headers: { host: `localhost:${config.port}` } }, res, '/raw/nota.html');
  assert.equal(res.status, 200);
  assert.match(String(res.headers['Content-Security-Policy']), /sandbox/);
  assert.match(String(res.headers['X-Content-Type-Options']), /nosniff/);
});

test('serveRaw rechaza host ajeno, tipo no permitido y ruta inexistente', (t) => {
  const originalRoot = config.root;
  const root = fs.mkdtempSync(path.join(__dirname, '.raw-'));
  config.root = root;
  t.after(() => {
    config.root = originalRoot;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const wrongHost = makeRes();
  serveRaw({ headers: { host: 'ejemplo.invalido' } }, wrongHost, '/raw/nota.html');
  assert.equal(wrongHost.status, 403);

  const wrongType = makeRes();
  serveRaw({ headers: { host: `localhost:${config.port}` } }, wrongType, '/raw/nota.exe');
  assert.equal(wrongType.status, 400);

  const missing = makeRes();
  serveRaw({ headers: { host: `localhost:${config.port}` } }, missing, '/raw/no.html');
  assert.equal(missing.status, 404);
});
