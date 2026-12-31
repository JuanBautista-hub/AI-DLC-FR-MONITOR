'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { Readable } = require('node:stream');
const { EventEmitter } = require('node:events');
const http = require('../../dist/server/lib/http');
const { createTerminalHandler } = require('../../dist/server/routes/terminal-routes');
const policy = require('../../dist/server/services/terminal-launcher-policy');

const projectRoot = path.resolve(process.cwd(), 'proyecto-raiz');
const TOKEN = 'token-secreto';

function exchange(method, body, headers = {}) {
  const req = Readable.from(body == null ? [] : [Buffer.from(body)]);
  req.method = method;
  req.headers = { host: 'localhost:5600', ...headers };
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

function jsonOf(res) {
  return JSON.parse(typeof res.body === 'string' ? res.body : Buffer.concat(res.chunks).toString('utf8'));
}

function makeTerminal(overrides = {}) {
  const calls = [];
  const state = {
    available: true,
    running: false,
    cwd: projectRoot,
    pid: null,
    cols: 100,
    rows: 30,
    startedAt: null,
    command: '',
    exitCode: null,
    error: '',
    ptyError: '',
  };
  return {
    calls,
    state,
    info: () => ({ ...state }),
    getBuffer: () => 'buffer inicial',
    getFiles: () => [{ path: 'docs/a.md', name: 'a.md' }],
    start: async (options) => {
      calls.push(['start', options]);
      Object.assign(state, { running: true, command: options.command, cwd: options.cwd || state.cwd });
      return { ...state };
    },
    write: (data) => {
      calls.push(['write', data]);
      return true;
    },
    resize: (cols, rows) => {
      calls.push(['resize', cols, rows]);
      return { ...state, cols, rows };
    },
    stop: async () => {
      calls.push(['stop']);
      state.running = false;
      return { ...state };
    },
    ...overrides,
  };
}

const contextSample = {
  context: { intent: 'int-1', phase: 'construction', stage: 'code-generation', status: 'Running', contextState: 'ok' },
  gates: [{ id: 'delivery-planning', stage: 'delivery-planning', artifactPath: null, artifactExists: false }],
  gateState: 'ok',
};
const metricsSample = { cpuPct: 37, ramPct: 62, collectedAt: '2026-01-01T00:00:00Z', available: true };

function handler(overrides = {}) {
  const terminal = overrides.terminal || makeTerminal();
  const metrics = overrides.metrics || { sample: () => metricsSample };
  const context = overrides.context || { read: () => contextSample };
  const handle = createTerminalHandler({
    config: { token: TOKEN, projectRoot, root: path.join(projectRoot, 'aidlc') },
    http,
    terminal,
    policy,
    metrics,
    context,
  });
  return { handle, terminal, metrics, context };
}

function assertProblem(res, status, instance) {
  assert.equal(res.status, status);
  assert.match(res.headers['Content-Type'], /application\/problem\+json/);
  const body = jsonOf(res);
  for (const field of ['type', 'title', 'status', 'detail', 'instance']) {
    assert.ok(field in body, `campo ${field}`);
  }
  assert.equal(body.status, status);
  assert.equal(body.instance, instance);
  assert.equal(typeof body.detail, 'string');
  assert.ok(body.detail.length > 0);
  return body;
}

test('GET /api/agent compone el estado extendido en un solo ciclo y /files reutiliza la lista', async () => {
  let metricsCalls = 0;
  let contextCalls = 0;
  const terminal = makeTerminal();
  const { handle } = handler({
    terminal,
    metrics: {
      sample: () => {
        metricsCalls += 1;
        return metricsSample;
      },
    },
    context: {
      read: () => {
        contextCalls += 1;
        return contextSample;
      },
    },
  });
  const state = exchange('GET');
  assert.equal(await handle(state.req, state.res, '/api/agent'), true);
  assert.equal(state.res.status, 200);
  const body = jsonOf(state.res);
  assert.deepEqual(Object.keys(body).sort(), ['buffer', 'context', 'files', 'gateState', 'gates', 'info', 'metrics']);
  assert.deepEqual(body.info, terminal.info());
  assert.equal(body.buffer, 'buffer inicial');
  assert.deepEqual(body.files, terminal.getFiles());
  assert.deepEqual(body.metrics, metricsSample);
  assert.deepEqual(body.context, contextSample.context);
  assert.deepEqual(body.gates, contextSample.gates);
  assert.equal(body.gateState, 'ok');
  assert.equal(metricsCalls, 1);
  assert.equal(contextCalls, 1);

  const files = exchange('GET');
  assert.equal(await handle(files.req, files.res, '/api/agent/files'), true);
  assert.equal(files.res.status, 200);
  assert.deepEqual(jsonOf(files.res), { files: terminal.getFiles() });
});

test('GET /api/agent y /files exigen sameOrigin con problem+json e instance', async () => {
  const { handle, terminal } = handler();
  const denied = exchange('GET', undefined, { origin: 'http://otro.example' });
  await handle(denied.req, denied.res, '/api/agent');
  assertProblem(denied.res, 403, '/api/agent');
  const deniedFiles = exchange('GET', undefined, { origin: 'http://otro.example' });
  await handle(deniedFiles.req, deniedFiles.res, '/api/agent/files');
  assertProblem(deniedFiles.res, 403, '/api/agent/files');
  assert.deepEqual(terminal.calls, []);
});

test('POST /api/agent/start rechaza lanzadores no permitidos con 400 RFC 9457 sin tocar el PTY', async () => {
  for (const command of ['OpenCode', 'claude; algo', ' opencode ', '   ', 123, 'opencode --help']) {
    const { handle, terminal } = handler();
    const result = exchange('POST', JSON.stringify({ command }), { 'x-viewer-token': TOKEN });
    await handle(result.req, result.res, '/api/agent/start');
    const body = assertProblem(result.res, 400, '/api/agent/start');
    assert.equal(body.type, '/problems/launcher-not-allowed');
    assert.equal(body.detail, 'No se puede iniciar la sesión: el lanzador seleccionado no está permitido.');
    assert.deepEqual(terminal.calls, []);
  }
});

test('POST /api/agent/start abre solo el shell con comando vacío o ausente', async () => {
  for (const payload of ['{"command":""}', '{}']) {
    const { handle, terminal } = handler();
    const result = exchange('POST', payload, { 'x-viewer-token': TOKEN });
    await handle(result.req, result.res, '/api/agent/start');
    assert.equal(result.res.status, 200);
    const body = jsonOf(result.res);
    assert.equal(body.ok, true);
    assert.equal(body.info.running, true);
    assert.equal(terminal.calls.length, 1);
    assert.equal(terminal.calls[0][0], 'start');
    assert.equal(terminal.calls[0][1].command, '');
    assert.equal(terminal.calls[0][1].cwd, projectRoot);
  }
});

test('POST /api/agent/start confina cwd al projectRoot', async () => {
  const outside = exchange('POST', JSON.stringify({ cwd: path.dirname(projectRoot) }), { 'x-viewer-token': TOKEN });
  const { handle, terminal } = handler();
  await handle(outside.req, outside.res, '/api/agent/start');
  const body = assertProblem(outside.res, 400, '/api/agent/start');
  assert.equal(body.detail, 'El directorio de trabajo debe estar dentro del proyecto.');
  assert.deepEqual(terminal.calls, []);

  const inside = exchange('POST', JSON.stringify({ cwd: 'sub' }), { 'x-viewer-token': TOKEN });
  await handle(inside.req, inside.res, '/api/agent/start');
  assert.equal(inside.res.status, 200);
  assert.equal(terminal.calls[0][1].cwd, path.resolve(projectRoot, 'sub'));
});

test('las escrituras exigen trustedLocal o token y no tocan el PTY si se rechazan', async () => {
  const { handle, terminal } = handler();
  const denied = exchange('POST', '{}', { origin: 'http://localhost:5600', 'x-viewer-token': 'otro' });
  await handle(denied.req, denied.res, '/api/agent/start');
  const body = assertProblem(denied.res, 403, '/api/agent/start');
  assert.equal(body.title, 'Acceso denegado');
  assert.deepEqual(terminal.calls, []);

  const badOrigin = exchange('POST', '{}', { origin: 'http://otro.example', 'x-viewer-token': TOKEN });
  await handle(badOrigin.req, badOrigin.res, '/api/agent/stop');
  assertProblem(badOrigin.res, 403, '/api/agent/stop');
  assert.deepEqual(terminal.calls, []);

  const trusted = exchange('POST', '{"command":"claude"}');
  await handle(trusted.req, trusted.res, '/api/agent/start');
  assert.equal(trusted.res.status, 200);
  assert.equal(terminal.calls.length, 1);
});

test('POST /api/agent* responde 400 RFC 9457 ante JSON inválido, cuerpo excesivo o no objeto', async () => {
  const { handle, terminal } = handler();
  const malformed = exchange('POST', '{', { 'x-viewer-token': TOKEN });
  await handle(malformed.req, malformed.res, '/api/agent/start');
  assertProblem(malformed.res, 400, '/api/agent/start');

  const oversized = exchange('POST', JSON.stringify({ cols: 90, rows: 30, relleno: 'x'.repeat(5000) }), {
    'x-viewer-token': TOKEN,
  });
  await handle(oversized.req, oversized.res, '/api/agent/resize');
  assertProblem(oversized.res, 400, '/api/agent/resize');

  const array = exchange('POST', '[]', { 'x-viewer-token': TOKEN });
  await handle(array.req, array.res, '/api/agent/start');
  assertProblem(array.res, 400, '/api/agent/start');
  assert.deepEqual(terminal.calls, []);
});

test('POST /api/agent/input sin sesión responde 409 y con sesión escribe los datos', async () => {
  const failing = handler({
    terminal: makeTerminal({
      write: () => {
        throw Object.assign(new Error('no hay una sesión de terminal activa'), { status: 409 });
      },
    }),
  });
  const conflict = exchange('POST', '{"data":"hola"}', { 'x-viewer-token': TOKEN });
  await failing.handle(conflict.req, conflict.res, '/api/agent/input');
  const body = assertProblem(conflict.res, 409, '/api/agent/input');
  assert.equal(body.title, 'Sin sesión activa');

  const { handle, terminal } = handler();
  const ok = exchange('POST', '{"data":"hola"}', { 'x-viewer-token': TOKEN });
  await handle(ok.req, ok.res, '/api/agent/input');
  assert.equal(ok.res.status, 200);
  assert.deepEqual(jsonOf(ok.res), { ok: true });
  assert.deepEqual(terminal.calls, [['write', 'hola']]);

  const invalid = exchange('POST', '{"data":42}', { 'x-viewer-token': TOKEN });
  await handle(invalid.req, invalid.res, '/api/agent/input');
  assertProblem(invalid.res, 400, '/api/agent/input');
});

test('POST /api/agent/stop responde 200 o 500 con detalle seguro y causa solo en consola', async (t) => {
  const { handle } = handler();
  const ok = exchange('POST', '{}', { 'x-viewer-token': TOKEN });
  await handle(ok.req, ok.res, '/api/agent/stop');
  assert.equal(ok.res.status, 200);
  assert.equal(jsonOf(ok.res).ok, true);

  const logged = [];
  t.mock.method(console, 'error', (...args) => logged.push(args.join(' ')));
  const failing = handler({
    terminal: makeTerminal({
      stop: async () => {
        throw new Error('fallo interno secreto');
      },
    }),
  });
  const failed = exchange('POST', '{}', { 'x-viewer-token': TOKEN });
  await failing.handle(failed.req, failed.res, '/api/agent/stop');
  const body = assertProblem(failed.res, 500, '/api/agent/stop');
  assert.equal(body.detail, 'No se pudo cerrar la sesión de terminal.');
  assert.equal(JSON.stringify(body).includes('fallo interno secreto'), false);
  assert.ok(logged.some((line) => line.includes('fallo interno secreto')));
});

test('POST /api/agent/start traduce 501 de PTY no disponible y oculta causas 500', async (t) => {
  const logged = [];
  t.mock.method(console, 'error', (...args) => logged.push(args.join(' ')));
  const unavailable = handler({
    terminal: makeTerminal({
      start: async () => {
        throw Object.assign(new Error('node-pty no está disponible'), { status: 501 });
      },
    }),
  });
  const result = exchange('POST', '{"command":"opencode"}', { 'x-viewer-token': TOKEN });
  await unavailable.handle(result.req, result.res, '/api/agent/start');
  const body = assertProblem(result.res, 501, '/api/agent/start');
  assert.equal(
    body.detail,
    'La terminal no está disponible en este entorno. La ventana sigue abierta para reintentar.',
  );

  const broken = handler({
    terminal: makeTerminal({
      start: async () => {
        throw new Error('traza interna secreta');
      },
    }),
  });
  const failed = exchange('POST', '{"command":"opencode"}', { 'x-viewer-token': TOKEN });
  await broken.handle(failed.req, failed.res, '/api/agent/start');
  const problem = assertProblem(failed.res, 500, '/api/agent/start');
  assert.equal(JSON.stringify(problem).includes('traza interna secreta'), false);
  assert.equal(problem.detail, 'No se pudo completar la operación.');
  assert.ok(logged.some((line) => line.includes('traza interna secreta')));
});

test('GET /api/agent degrada métricas y contexto en bloques aislados y sigue respondiendo 200', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { handle } = handler({
    metrics: {
      sample: () => {
        throw new Error('os falla');
      },
    },
    context: {
      read: () => {
        throw new Error('estado ilegible');
      },
    },
  });
  const result = exchange('GET');
  await handle(result.req, result.res, '/api/agent');
  assert.equal(result.res.status, 200);
  const body = jsonOf(result.res);
  assert.equal(body.metrics.available, false);
  assert.equal(body.metrics.cpuPct, null);
  assert.equal(body.metrics.ramPct, null);
  assert.equal(typeof body.metrics.collectedAt, 'string');
  assert.equal(body.context.contextState, 'unreadable');
  assert.equal(body.context.intent, '');
  assert.equal(body.gateState, 'unreadable');
  assert.deepEqual(body.gates, []);
  assert.equal(body.info.available, true);
});
