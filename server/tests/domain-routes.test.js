'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { EventEmitter } = require('node:events');
const { config } = require('../../dist/server/infra/config');
const ai = require('../../dist/server/services/ai');
const terminal = require('../../dist/server/services/agent');
const { handleAi, handleTerminal } = require('../../dist/server/routes/route-adapters');

function exchange(method, body, headers = {}) {
  const req = Readable.from(body == null ? [] : [Buffer.from(body)]);
  req.method = method;
  req.headers = { host: `localhost:${config.port}`, ...headers };
  const res = Object.assign(new EventEmitter(), {
    headersSent: false,
    writableEnded: false,
    chunks: [],
    writeHead(status, responseHeaders) {
      this.status = status;
      this.headers = responseHeaders;
      this.headersSent = true;
    },
    write(chunk) {
      this.chunks.push(chunk);
    },
    end(payload) {
      if (payload != null) this.chunks.push(payload);
      this.body = payload;
      this.writableEnded = true;
    },
  });
  return { req, res };
}

test('la ruta de IA despacha el análisis y serializa los eventos como SSE', async (t) => {
  let received;
  t.mock.method(ai, 'analyzeStream', async (body, options) => {
    received = { body, options };
    options.onEvent({ type: 'delta', text: 'hola' });
  });
  const { req, res } = exchange('POST', '{"prompt":"hola"}');
  assert.equal(await handleAi(req, res, '/api/ai/analyze'), true);
  assert.deepEqual(received.body, { prompt: 'hola' });
  assert.equal(typeof received.options.signal.aborted, 'boolean');
  assert.equal(res.status, 200);
  assert.match(res.headers['Content-Type'], /text\/event-stream/);
  assert.match(res.chunks.join(''), /data: \{"type":"delta","text":"hola"\}/);
  assert.equal(res.writableEnded, true);
});

test('una validación fallida del análisis responde error y no un 200 SSE vacío', async (t) => {
  t.mock.method(ai, 'analyzeStream', async () => {
    throw Object.assign(new Error('escribe una pregunta'), { status: 400 });
  });
  const { req, res } = exchange('POST', '{"prompt":""}');
  assert.equal(await handleAi(req, res, '/api/ai/analyze'), true);
  assert.equal(res.status, 400);
  assert.match(res.headers['Content-Type'], /application\/problem\+json/);
  assert.equal(res.writableEnded, true);
});

test('la ruta de IA rechaza origen ajeno, JSON inválido y oculta errores internos', async (t) => {
  const denied = exchange('POST', '{}', { origin: 'http://otro.example' });
  await handleAi(denied.req, denied.res, '/api/ai/config');
  assert.equal(denied.res.status, 403);
  const malformed = exchange('POST', '{');
  await handleAi(malformed.req, malformed.res, '/api/ai/analyze');
  assert.equal(malformed.res.status, 400);
  t.mock.method(ai, 'publicConfig', () => {
    throw new Error('secreto interno');
  });
  const failed = exchange('GET');
  await handleAi(failed.req, failed.res, '/api/ai/config');
  assert.equal(failed.res.status, 500);
  assert.doesNotMatch(String(failed.res.body), /secreto interno/);
  const unmatched = exchange('GET');
  assert.equal(await handleAi(unmatched.req, unmatched.res, '/api/desconocida'), false);
});

test('la ruta de terminal despacha entrada y resize al servicio', async (t) => {
  const inputs = [];
  t.mock.method(terminal, 'write', (data) => {
    inputs.push(data);
  });
  t.mock.method(terminal, 'resize', (cols, rows) => ({ cols, rows }));
  const input = exchange('POST', '{"data":"hola"}');
  assert.equal(await handleTerminal(input.req, input.res, '/api/agent/input'), true);
  assert.deepEqual(inputs, ['hola']);
  assert.equal(input.res.status, 200);
  const resized = exchange('POST', '{"cols":90,"rows":30}');
  await handleTerminal(resized.req, resized.res, '/api/agent/resize');
  assert.deepEqual(JSON.parse(resized.res.body).info, { cols: 90, rows: 30 });
});

test('la ruta de terminal rechaza escritura no autorizada y errores de servicio', async (t) => {
  const denied = exchange('POST', '{}', { origin: 'http://otro.example' });
  await handleTerminal(denied.req, denied.res, '/api/agent/start');
  assert.equal(denied.res.status, 403);
  t.mock.method(terminal, 'write', () => {
    throw Object.assign(new Error('sin sesión'), { status: 409 });
  });
  const failed = exchange('POST', '{"data":"hola"}');
  await handleTerminal(failed.req, failed.res, '/api/agent/input');
  assert.equal(failed.res.status, 409);
  assert.match(failed.res.headers['Content-Type'], /application\/problem\+json/);
  const unmatched = exchange('DELETE');
  assert.equal(await handleTerminal(unmatched.req, unmatched.res, '/api/agent'), false);
});

test('el adaptador de terminal acepta un puerto inyectado sin usar el PTY real', async () => {
  const { createTerminalHandler } = require('../../dist/server/routes/terminal-routes');
  const calls = [];
  const handler = createTerminalHandler({
    config,
    http: require('../../dist/server/lib/http'),
    terminal: { write: (value) => calls.push(value) },
  });
  const { req, res } = exchange('POST', '{"data":"entrada"}');
  assert.equal(await handler(req, res, '/api/agent/input'), true);
  assert.deepEqual(calls, ['entrada']);
  assert.equal(res.status, 200);
});
