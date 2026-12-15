'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { handle } = require('../../dist/server/routes/routes');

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
  if (route.statusCode === 503) {
    const problem = JSON.parse(String(route.body));
    assert.equal(problem.status, 503);
    assert.equal(problem.title, 'Error interno');
  }
  const traversal = await request('/app/../../package.json');
  assert.equal(traversal.statusCode, 404);
});

test('aplica controles de origen en API y da respuesta consistente a rutas desconocidas', async () => {
  const forbidden = await request('/api/fs');
  assert.equal(forbidden.statusCode, 403);
  const unknown = await request('/no-existe');
  assert.equal(unknown.statusCode, 404);
  assert.equal(unknown.headers['Content-Type'], 'application/problem+json; charset=utf-8');
  assert.equal(JSON.parse(unknown.body).status, 404);
  assert.equal(JSON.parse(unknown.body).detail, 'no encontrado');
});

test('valida el cuerpo y permisos antes de aceptar notificaciones', async () => {
  const denied = await request('/api/notify', { method: 'POST', body: '{"message":"hola"}' });
  assert.equal(denied.statusCode, 403);
  const malformed = await request('/api/notify', { method: 'POST', headers: { host: 'localhost:5600' }, body: '{' });
  assert.equal(malformed.statusCode, 400);
  assert.equal(malformed.headers['Content-Type'], 'application/problem+json; charset=utf-8');
  assert.equal(JSON.parse(malformed.body).status, 400);
  assert.equal(JSON.parse(malformed.body).detail, 'JSON inválido');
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

test('las rutas de terminal conservan autorización y validación del cuerpo', async () => {
  const denied = await request('/api/agent/start', { method: 'POST', body: '{}' });
  assert.equal(denied.statusCode, 403);
  const malformed = await request('/api/agent/start', {
    method: 'POST',
    headers: { host: 'localhost:5600' },
    body: '{',
  });
  assert.equal(malformed.statusCode, 400);
  const info = await request('/api/agent', { headers: { host: 'localhost:5600' } });
  assert.equal(info.statusCode, 200);
  assert.equal(typeof JSON.parse(info.body).info.running, 'boolean');
});

test('las rutas de IA conservan controles de origen y JSON', async () => {
  const denied = await request('/api/ai/config');
  assert.equal(denied.statusCode, 403);
  const invalid = await request('/api/ai/config', {
    method: 'POST',
    headers: { host: 'localhost:5600' },
    body: '{',
  });
  assert.equal(invalid.statusCode, 400);
  const config = await request('/api/ai/config', { headers: { host: 'localhost:5600' } });
  assert.equal(config.statusCode, 200);
  assert.equal(typeof JSON.parse(config.body).config, 'object');
});

test('aprobaciones conservan creación, validación y resolución por dominio', async () => {
  const headers = { host: 'localhost:5600' };
  const id = `prueba-ruta-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const created = await request('/api/approvals', {
    method: 'POST',
    headers,
    body: JSON.stringify({ id, title: 'Revisar' }),
  });
  assert.equal(created.statusCode, 200);
  assert.equal(JSON.parse(created.body).approval.status, 'pending');
  const invalid = await request(`/api/approvals/${id}`, {
    method: 'POST',
    headers,
    body: '{"decision":"otro"}',
  });
  assert.equal(invalid.statusCode, 400);
  const resolved = await request(`/api/approvals/${id}`, {
    method: 'POST',
    headers,
    body: '{"decision":"approved"}',
  });
  assert.equal(JSON.parse(resolved.body).approval.status, 'approved');
});

test('rutas de proyecto y archivos preservan errores y acceso local', async () => {
  const headers = { host: 'localhost:5600' };
  assert.equal((await request('/api/project', { headers })).statusCode, 200);
  assert.equal((await request('/api/fs', { headers })).statusCode, 200);
  const denied = await request('/api/file?path=../fuera.txt', { headers });
  assert.equal(denied.statusCode, 400);
  assert.match(denied.headers['Content-Type'], /application\/problem\+json/);
  assert.equal((await request('/api/root', { method: 'POST', headers, body: '{}' })).statusCode, 403);
});

test('notificaciones y actividad mantienen sus rutas, métodos y protección de origen', async () => {
  const headers = { host: 'localhost:5600' };
  const denied = await request('/api/activity');
  assert.equal(denied.statusCode, 403);
  assert.match(denied.headers['Content-Type'], /application\/problem\+json/);
  const invalid = await request('/api/notify', { method: 'POST', headers, body: '{}' });
  assert.equal(invalid.statusCode, 400);
  const created = await request('/api/notify', {
    method: 'POST',
    headers,
    body: JSON.stringify({ message: 'aviso de prueba' }),
  });
  assert.equal(created.statusCode, 200);
  const list = await request('/api/notifications', { headers });
  assert.equal(list.statusCode, 200);
  assert.ok(JSON.parse(list.body).notifications.some((item) => item.message === 'aviso de prueba'));
});

test('archivos y aprobaciones rechazan entradas inválidas sin cambiar los contratos', async () => {
  const headers = { host: 'localhost:5600' };
  const invalidFile = await request('/api/file?path=no-permitido.exe', { headers });
  assert.equal(invalidFile.statusCode, 400);
  const missingApproval = await request('/api/approvals/inexistente', {
    method: 'POST',
    headers,
    body: '{"decision":"approved"}',
  });
  assert.equal(missingApproval.statusCode, 404);
  const forbiddenOrigin = await request('/api/approvals', {
    headers: { host: 'localhost:5600', origin: 'http://otro.example' },
  });
  assert.equal(forbiddenOrigin.statusCode, 403);
});
