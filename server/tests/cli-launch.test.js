'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { Readable } = require('node:stream');

const { config } = require('../../dist/server/infra/config');
const http = require('../../dist/server/lib/http');
const { buildLaunchCommand, listRunners, normalizeDescription } = require('../../dist/server/services/command-catalog');
const { createCliHandler } = require('../../dist/server/routes/cli-routes');

function exchange(method, body, headers = {}) {
  const req = Object.assign(Readable.from(body == null ? [] : [Buffer.from(body)]), {
    method,
    headers: { host: `localhost:${config.port}`, ...headers },
  });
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
      this.body = payload == null ? '' : String(payload);
      this.writableEnded = true;
    },
  });
  return { req, res };
}

function parseBody(res) {
  return JSON.parse(String(res.body));
}

function fixture(overrides = {}) {
  const writes = [];
  const info = { available: true, running: false, ...overrides.info };
  const agent = {
    info: () => info,
    write: (data) => {
      if (overrides.writeError) throw overrides.writeError;
      writes.push(data);
      return true;
    },
  };
  const handler = createCliHandler({ config, http, agent });
  return { handler, writes, info };
}

function post(handler, payload, headers = {}) {
  const host = `localhost:${config.port}`;
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const { req, res } = exchange('POST', body, {
    origin: `http://${host}`,
    'x-viewer-token': config.token,
    ...headers,
  });
  return handler(req, res, '/api/cli/launch').then((handled) => ({ handled, req, res }));
}

test('expone los runners allowlisted y rechaza otros orígenes', async () => {
  const { handler } = fixture();
  const ids = listRunners().map((runner) => runner.id);
  assert.deepEqual(ids, ['feature', 'bugfix', 'express', 'mvp', 'security-patch', 'compose']);

  const host = `localhost:${config.port}`;
  const ok = exchange('GET', null, { origin: `http://${host}` });
  assert.equal(await handler(ok.req, ok.res, '/api/cli/runners'), true);
  assert.equal(ok.res.status, 200);
  assert.deepEqual(
    parseBody(ok.res).runners.map((runner) => runner.id),
    ids,
  );

  const denied = exchange('GET', null, { origin: 'http://otro.example' });
  assert.equal(await handler(denied.req, denied.res, '/api/cli/runners'), true);
  assert.equal(denied.res.status, 403);
  assert.match(denied.res.headers['Content-Type'], /application\/problem\+json/);
});

test('construye el comando slash desde el catálogo sin escribir en la terminal', async () => {
  const { handler, writes } = fixture();
  const preview = await post(handler, { runnerId: 'feature', description: 'Crear una calculadora', action: 'preview' });
  assert.equal(preview.handled, true);
  assert.equal(preview.res.status, 200);
  assert.deepEqual(parseBody(preview.res), {
    ok: true,
    command: '/aidlc --scope feature "Crear una calculadora"',
    runner: listRunners().find((runner) => runner.id === 'feature'),
    sent: false,
  });
  assert.equal(writes.length, 0);

  const compose = await post(handler, { runnerId: 'compose', description: 'Un plan a medida', action: 'copy' });
  assert.equal(compose.res.status, 200);
  assert.equal(parseBody(compose.res).command, '/aidlc compose "Un plan a medida"');
  assert.equal(parseBody(compose.res).sent, false);
  assert.equal(writes.length, 0);
});

test('envía el comando al PTY solo cuando la sesión está activa', async () => {
  const stopped = fixture();
  const refused = await post(stopped.handler, { runnerId: 'bugfix', description: 'Arreglar el botón', action: 'send' });
  assert.equal(refused.res.status, 409);
  assert.match(refused.res.headers['Content-Type'], /application\/problem\+json/);
  assert.equal(parseBody(refused.res).type, '/problems/terminal-not-running');
  assert.equal(stopped.writes.length, 0);

  const running = fixture({ info: { running: true } });
  const sent = await post(running.handler, { runnerId: 'bugfix', description: 'Arreglar el botón', action: 'send' });
  assert.equal(sent.res.status, 200);
  assert.equal(parseBody(sent.res).sent, true);
  assert.deepEqual(running.writes, ['/aidlc --scope bugfix "Arreglar el botón"\r']);

  const failed = fixture({
    info: { running: true },
    writeError: Object.assign(new Error('sin sesión'), { status: 409 }),
  });
  const error = await post(failed.handler, { runnerId: 'mvp', description: 'Un MVP', action: 'send' });
  assert.equal(error.res.status, 409);
  assert.match(error.res.headers['Content-Type'], /application\/problem\+json/);
});

test('rechaza runners desconocidos, descripciones inválidas y acciones no permitidas con RFC 9457', async () => {
  const { handler, writes } = fixture();
  for (const payload of [
    { runnerId: 'delete-all', description: 'algo', action: 'preview' },
    { runnerId: 'feature', description: '', action: 'preview' },
    { runnerId: 'feature', description: '   ', action: 'preview' },
    { runnerId: 'feature', description: 'línea 1\nlínea 2', action: 'preview' },
    { runnerId: 'feature', description: 'texto con \u001b[31m escape', action: 'preview' },
    { runnerId: 'feature', description: 'x'.repeat(2001), action: 'preview' },
    { runnerId: 'feature', description: 'algo', action: 'run' },
    { runnerId: 'feature', description: 'algo', action: 'send', extra: true },
  ]) {
    const result = await post(handler, payload);
    assert.equal(result.res.status, 400, JSON.stringify(payload));
    assert.match(result.res.headers['Content-Type'], /application\/problem\+json/);
    assert.equal(parseBody(result.res).status, 400);
  }
  const malformed = await post(handler, '{');
  assert.equal(malformed.res.status, 400);
  const arrayBody = await post(handler, '[]');
  assert.equal(arrayBody.res.status, 400);
  const badMethod = exchange('GET', null, { origin: `http://localhost:${config.port}` });
  assert.equal(await handler(badMethod.req, badMethod.res, '/api/cli/launch'), true);
  assert.equal(badMethod.res.status, 400);
  assert.equal(writes.length, 0);
});

test('exige origen local y token para lanzar comandos', async () => {
  const { handler, writes } = fixture({ info: { running: true } });
  const host = `localhost:${config.port}`;
  for (const headers of [
    { origin: 'http://otro.example' },
    { origin: undefined, 'x-viewer-token': undefined, noOrigin: true },
    { origin: `http://${host}`, 'x-viewer-token': 'incorrecto' },
  ]) {
    const { req, res } = exchange('POST', JSON.stringify({ runnerId: 'feature', description: 'x', action: 'send' }), {
      host,
      ...(headers.origin ? { origin: headers.origin } : {}),
      ...(headers['x-viewer-token'] ? { 'x-viewer-token': headers['x-viewer-token'] } : {}),
    });
    assert.equal(await handler(req, res, '/api/cli/launch'), true);
    assert.equal(res.status, 403);
    assert.match(res.headers['Content-Type'], /application\/problem\+json/);
  }
  assert.equal(writes.length, 0);
  const unmatched = exchange('GET', null);
  assert.equal(await handler(unmatched.req, unmatched.res, '/api/cli/otra'), false);
});

test('normaliza espacios y escapa comillas en la descripción', () => {
  assert.equal(normalizeDescription('  hola   mundo  '), 'hola mundo');
  const built = buildLaunchCommand('feature', 'corrige "esto"');
  assert.equal(built.command, '/aidlc --scope feature "corrige \\"esto\\""');
  assert.throws(() => normalizeDescription('a\rb'), { status: 400 });
  assert.throws(() => buildLaunchCommand('nope', 'x'), { status: 400 });
});
