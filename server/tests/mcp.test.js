'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { config } = require('../../dist/server/infra/config');
const { mcp } = require('../../dist/server/routes/route-adapters');
const { handle } = mcp;

function request(body, headers = {}) {
  const req = Readable.from(body == null ? [] : [Buffer.from(body)]);
  req.method = 'POST';
  req.url = '/mcp';
  req.headers = { host: `localhost:${config.port}`, ...headers };
  const res = {
    statusCode: 0,
    headers: {},
    writeHead(status, responseHeaders) {
      this.statusCode = status;
      this.headers = responseHeaders;
    },
    end(payload) {
      this.body = payload;
    },
  };
  return { req, res };
}

test('las peticiones MCP de otro host se rechazan como problema del visor', async () => {
  const { req, res } = request('{}', { host: 'ejemplo.invalido' });
  await handle(req, res);
  assert.equal(res.statusCode, 403);
  assert.match(res.headers['Content-Type'], /application\/problem\+json/);
  assert.equal(JSON.parse(res.body).status, 403);
});

test('un cuerpo MCP inválido responde JSON-RPC de análisis en application/json', async () => {
  const { req, res } = request('{');
  await handle(req, res);
  assert.equal(res.statusCode, 400);
  assert.match(res.headers['Content-Type'], /application\/json/);
  const body = JSON.parse(res.body);
  assert.equal(body.jsonrpc, '2.0');
  assert.equal(body.error.code, -32700);
});

test('sin el token MCP configurado, la falta de autorización es un problema con título propio', async () => {
  const previous = config.mcpToken;
  config.mcpToken = 'token-requerido';
  try {
    const { req, res } = request('{}');
    await handle(req, res);
    assert.equal(res.statusCode, 401);
    assert.match(res.headers['Content-Type'], /application\/problem\+json/);
    const body = JSON.parse(res.body);
    assert.equal(body.status, 401);
    assert.equal(body.title, 'No autorizado');
  } finally {
    config.mcpToken = previous;
  }
});
