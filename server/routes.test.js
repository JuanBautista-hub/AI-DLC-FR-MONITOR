'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { handle } = require('./routes');

async function request(url, { method = 'GET', headers = {}, body = '' } = {}) {
  const req = Readable.from(body ? [Buffer.from(body)] : []);
  req.url = url;
  req.method = method;
  req.headers = headers;
  const res = {
    headersSent: false,
    writeHead(statusCode, responseHeaders) {
      this.statusCode = statusCode;
      this.headers = responseHeaders;
      this.headersSent = true;
    },
    end(content) {
      this.body = content;
    },
  };
  await handle(req, res);
  return res;
}

test('redirige la raíz y restringe vistas antiguas', async () => {
  const redirect = await request('/');
  assert.equal(redirect.statusCode, 302);
  assert.equal(redirect.headers.Location, '/app/intents');
  const legacy = await request('/legacy');
  assert.equal(legacy.statusCode, 200);
  assert.match(legacy.headers['Content-Type'], /text\/html/);
});

test('sirve Angular con fallback SPA y rechaza recursos que escapan del build', async () => {
  const route = await request('/app/project');
  assert.ok([200, 503].includes(route.statusCode));
  if (route.statusCode === 503) assert.match(String(route.body), /no está compilada/);
  const traversal = await request('/app/../../package.json');
  assert.equal(traversal.statusCode, 404);
});

test('aplica controles de origen en API y da respuesta consistente a rutas desconocidas', async () => {
  const forbidden = await request('/api/fs');
  assert.equal(forbidden.statusCode, 403);
  const unknown = await request('/no-existe');
  assert.equal(unknown.statusCode, 404);
  assert.deepEqual(JSON.parse(unknown.body), { error: 'no encontrado' });
});

test('valida el cuerpo y permisos antes de aceptar notificaciones', async () => {
  const denied = await request('/api/notify', { method: 'POST', body: '{"message":"hola"}' });
  assert.equal(denied.statusCode, 403);
  const malformed = await request('/api/notify', { method: 'POST', headers: { host: 'localhost:5600' }, body: '{' });
  assert.equal(malformed.statusCode, 400);
  assert.deepEqual(JSON.parse(malformed.body), { error: 'JSON inválido' });
});

test('redirecciona intents solo con origen permitido', async () => {
  const denied = await request('/intents/demo');
  assert.equal(denied.statusCode, 403);
  const allowed = await request('/intents/demo', {
    headers: { host: 'localhost:5600', origin: 'http://localhost:5600' },
  });
  assert.equal(allowed.statusCode, 302);
  assert.equal(allowed.headers.Location, '/app/intents/demo');
});
