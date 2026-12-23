'use strict';

const fs = require('node:fs');
const path = require('node:path');

process.env.AIDLC_PRE_CONSTRUCTION_HEARTBEAT_MS = '25';
process.env.AIDLC_PRE_CONSTRUCTION_POLL_MS = '60000';

// Stub de persistencia en memoria: evita abrir SQLite sobre el almacén real y
// deja la configuración aislada entre pruebas.
const dbPath = require.resolve('../../dist/server/infra/db');
const memory = new Map();
const fakeDb = {
  get(key) {
    return memory.has(key) ? memory.get(key) : null;
  },
  set(key, value) {
    memory.set(key, String(value));
  },
  del(key) {
    memory.delete(key);
  },
  keys() {
    return [...memory.keys()];
  },
  backend() {
    return 'memory';
  },
  getJSON(key, fallback) {
    const raw = fakeDb.get(key);
    if (raw == null) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  setJSON(key, value) {
    fakeDb.set(key, JSON.stringify(value));
  },
  DB_FILE: '',
  JSON_FILE: '',
  DATA_DIR: '',
};
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: fakeDb,
  children: [],
  paths: [],
};

const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { EventEmitter } = require('node:events');

const { config } = require('../../dist/server/infra/config');
const db = require('../../dist/server/infra/db');
const { handle } = require('../../dist/server/routes/routes');
const remindersService = require('../../dist/server/services/pre-construction-reminders');

const DATABASE_PROMPT =
  '(Opcional) Antes de escribir código o migraciones en Construction, genera el diseño lógico de la base de datos en ' +
  'database-schema.md con un diagrama mermaid erDiagram y el diccionario de datos (tablas, columnas, PK/FK y relaciones).';

const MOCKUPS_PROMPT_PENPOT =
  '(Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ' +
  'ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en penpot.';

const originalRoot = config.root;
const originalProjectRoot = config.projectRoot;
const tempWorkspaces = [];
let workspaceCounter = 0;
let workspace;

function createResponse() {
  const res = Object.assign(new EventEmitter(), {
    headersSent: false,
    writableEnded: false,
    chunks: [],
    writeHead(statusCode, headers) {
      this.statusCode = statusCode;
      this.headers = headers;
      this.headersSent = true;
    },
    write(chunk) {
      this.chunks.push(Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk));
      return true;
    },
    end(payload) {
      if (payload != null) this.chunks.push(Buffer.isBuffer(payload) ? payload.toString('utf8') : String(payload));
      this.body = payload;
      this.writableEnded = true;
    },
    close() {
      this.emit('close');
    },
  });
  return res;
}

async function call(url, options = {}) {
  const { method = 'GET', headers = {}, body, origin = true, token = true } = options;
  const host = `localhost:${config.port}`;
  const reqHeaders = { host, ...headers };
  if (origin && !Object.prototype.hasOwnProperty.call(reqHeaders, 'origin')) {
    reqHeaders.origin = `http://${host}`;
  }
  if (token && !Object.prototype.hasOwnProperty.call(reqHeaders, 'x-viewer-token')) {
    reqHeaders['x-viewer-token'] = config.token;
  }
  const payload = body === undefined || body === null ? null : typeof body === 'string' ? body : JSON.stringify(body);
  const req = Readable.from(payload === null ? [] : [Buffer.from(payload)]);
  req.url = url;
  req.method = method;
  req.headers = reqHeaders;
  const res = createResponse();
  await handle(req, res);
  return res;
}

function assertProblem(res, expectedStatus, expectedType) {
  assert.equal(res.statusCode, expectedStatus);
  assert.match(String(res.headers['Content-Type']), /^application\/problem\+json/);
  const body = JSON.parse(String(res.body));
  assert.equal(body.status, expectedStatus);
  assert.equal(typeof body.type, 'string');
  assert.equal(typeof body.title, 'string');
  assert.equal(typeof body.detail, 'string');
  assert.equal(typeof body.instance, 'string');
  if (expectedType) assert.equal(body.type, expectedType);
  return body;
}

function parseSseEvents(chunks) {
  const text = chunks.join('');
  const blocks = text.split('\n\n').filter((block) => block.trim().length > 0);
  return blocks.map((block) => {
    const lines = block.split('\n');
    const idLine = lines.find((line) => line.startsWith('id: '));
    const dataLine = lines.find((line) => line.startsWith('data: '));
    const entry = { id: idLine ? idLine.slice(4) : null, raw: block };
    if (dataLine) entry.data = JSON.parse(dataLine.slice(6));
    return entry;
  });
}

function setupWorkspace() {
  workspaceCounter += 1;
  const intent = `261217-routes-${workspaceCounter}-test`;
  const base = fs.mkdtempSync(path.join(__dirname, '.tmp-preconstruction-ws-'));
  tempWorkspaces.push(base);
  const root = path.join(base, 'aidlc');
  const intentsDir = path.join(root, 'spaces', 'default', 'intents');
  const record = path.join(intentsDir, intent);
  const artifactsDir = path.join(record, 'inception', 'pre-construction');
  fs.mkdirSync(artifactsDir, { recursive: true });
  fs.writeFileSync(path.join(intentsDir, 'active-intent'), intent, 'utf8');
  config.root = root;
  config.projectRoot = base;
  return { base, root, intentsDir, record, intent, artifactsDir };
}

test.beforeEach(() => {
  workspace = setupWorkspace();
  db.del(config.preConstructionRemindersKey);
});

test.afterEach(() => {
  config.root = originalRoot;
  config.projectRoot = originalProjectRoot;
  for (const base of tempWorkspaces.splice(0)) {
    try {
      fs.rmSync(base, { recursive: true, force: true });
    } catch {
      /* limpieza best-effort */
    }
  }
});

test('GET /api/pre-construction/reminders devuelve RemindersState con defaults y prompts', async () => {
  const res = await call(`/api/pre-construction/reminders?intent=${workspace.intent}`);
  assert.equal(res.statusCode, 200);
  assert.match(String(res.headers['Content-Type']), /application\/json/);
  const state = JSON.parse(res.body);
  assert.equal(state.intent, workspace.intent);
  assert.equal(state.configuration.database.status, 'pending');
  assert.equal(state.configuration.uiMockups.tool, 'penpot');
  assert.equal(state.applicability.database, 'applies');
  assert.equal(state.applicability.uiMockups, 'applies');
  assert.equal(state.prompts.database, DATABASE_PROMPT);
  assert.equal(state.prompts.uiMockups, MOCKUPS_PROMPT_PENPOT);
});

test('GET /reminders valida el parámetro intent con 400 y 404 y errores RFC 9457', async () => {
  const missing = await call('/api/pre-construction/reminders');
  assertProblem(missing, 400, '/problems/invalid-request');
  const invalid = await call('/api/pre-construction/reminders?intent=..');
  assertProblem(invalid, 400, '/problems/invalid-request');
  const notFound = await call('/api/pre-construction/reminders?intent=no-existe');
  assertProblem(notFound, 404, '/problems/not-found');
  const body = JSON.parse(notFound.body);
  assert.equal(body.instance, '/api/pre-construction/reminders');
});

test('las rutas HTTP C1 exigen mismo origen y x-viewer-token', async () => {
  const url = `/api/pre-construction/reminders?intent=${workspace.intent}`;
  const foreign = await call(url, { origin: false, headers: { origin: 'http://otro.example' } });
  assertProblem(foreign, 403, '/problems/origin-not-allowed');
  const noToken = await call(url, { token: false });
  assertProblem(noToken, 403, '/problems/forbidden');
  const wrongToken = await call(url, { headers: { 'x-viewer-token': 'token-incorrecto' } });
  assertProblem(wrongToken, 403, '/problems/forbidden');
});

test('PUT /reminders aplica una actualización parcial y persiste el resultado', async () => {
  const put = await call(`/api/pre-construction/reminders?intent=${workspace.intent}`, {
    method: 'PUT',
    body: { database: { enabled: false }, uiMockups: { tool: 'figma', externalUrl: 'https://figma.com/file/1' } },
  });
  assert.equal(put.statusCode, 200);
  const state = JSON.parse(put.body);
  assert.equal(state.configuration.database.enabled, false);
  assert.equal(state.configuration.database.status, 'pending');
  assert.equal(state.configuration.uiMockups.tool, 'figma');
  assert.equal(state.configuration.uiMockups.externalUrl, 'https://figma.com/file/1');

  const get = await call(`/api/pre-construction/reminders?intent=${workspace.intent}`);
  const persisted = JSON.parse(get.body);
  assert.equal(persisted.configuration.database.enabled, false);
  assert.equal(persisted.configuration.uiMockups.tool, 'figma');
});

test('PUT /reminders rechaza status y valores inválidos con 400 sin alterar la configuración', async () => {
  const url = `/api/pre-construction/reminders?intent=${workspace.intent}`;
  const withStatus = await call(url, { method: 'PUT', body: { database: { status: 'approved' } } });
  assertProblem(withStatus, 400, '/problems/invalid-request');
  const invalidTool = await call(url, { method: 'PUT', body: { uiMockups: { tool: 'sketch' } } });
  assertProblem(invalidTool, 400, '/problems/invalid-request');
  const invalidUrl = await call(url, { method: 'PUT', body: { uiMockups: { externalUrl: 'javascript:alert(1)' } } });
  assertProblem(invalidUrl, 400, '/problems/invalid-request');
  const unknown = await call(url, { method: 'PUT', body: { intent: workspace.intent } });
  assertProblem(unknown, 400, '/problems/invalid-request');
  const malformed = await call(url, { method: 'PUT', body: '{' });
  assertProblem(malformed, 400, '/problems/invalid-request');
  const list = await call(url, { method: 'PUT', body: [] });
  assertProblem(list, 400, '/problems/invalid-request');

  const current = await call(url);
  const state = JSON.parse(current.body);
  assert.equal(state.configuration.database.status, 'pending');
  assert.equal(state.configuration.uiMockups.tool, 'penpot');
});

test('PUT /reminders sin intent explícito usa el intent activo y conserva status al detectar artefacto', async () => {
  fs.writeFileSync(path.join(workspace.artifactsDir, 'database-schema.md'), '# ERD\n', 'utf8');
  const before = await call(`/api/pre-construction/reminders?intent=${workspace.intent}`);
  assert.equal(JSON.parse(before.body).configuration.database.status, 'drafted');

  const put = await call('/api/pre-construction/reminders', { method: 'PUT', body: { database: { enabled: false } } });
  assert.equal(put.statusCode, 200);
  const state = JSON.parse(put.body);
  assert.equal(state.intent, workspace.intent);
  assert.equal(state.configuration.database.enabled, false);
  assert.equal(state.configuration.database.status, 'drafted');
});

test('POST /reminders/continue marca skipped los aplicables, es idempotente y responde 404 si el intent no existe', async () => {
  const url = '/api/pre-construction/reminders/continue';
  const first = await call(url, { method: 'POST', body: { intent: workspace.intent } });
  assert.equal(first.statusCode, 200);
  const state = JSON.parse(first.body);
  assert.equal(state.configuration.database.status, 'skipped');
  assert.equal(state.configuration.uiMockups.status, 'skipped');
  assert.equal(state.applicability.database, 'not-applicable');

  const second = await call(url, { method: 'POST', body: { intent: workspace.intent } });
  assert.equal(second.statusCode, 200);
  assert.equal(JSON.parse(second.body).configuration.database.status, 'skipped');

  const missing = await call(url, { method: 'POST', body: {} });
  assertProblem(missing, 400, '/problems/invalid-request');
  const notFound = await call(url, { method: 'POST', body: { intent: 'no-existe' } });
  assertProblem(notFound, 404, '/problems/not-found');
  const denied = await call(url, { method: 'POST', body: { intent: workspace.intent }, token: false });
  assertProblem(denied, 403, '/problems/forbidden');
});

test('POST /reminders/{reminder}/disable cambia enabled sin tocar status y rechaza claves inválidas', async () => {
  const url = `/api/pre-construction/reminders/database/disable?intent=${workspace.intent}`;
  const first = await call(url, { method: 'POST' });
  assert.equal(first.statusCode, 200);
  const state = JSON.parse(first.body);
  assert.equal(state.configuration.database.enabled, false);
  assert.equal(state.configuration.database.status, 'pending');
  assert.equal(state.applicability.database, 'not-applicable');

  const second = await call(url, { method: 'POST' });
  assert.equal(second.statusCode, 200);
  assert.equal(JSON.parse(second.body).configuration.database.enabled, false);

  const invalid = await call(`/api/pre-construction/reminders/otro/disable?intent=${workspace.intent}`, {
    method: 'POST',
  });
  assertProblem(invalid, 400, '/problems/invalid-request');
  const denied = await call(url, { method: 'POST', token: false });
  assertProblem(denied, 403, '/problems/forbidden');
});

test('POST /reminders/{reminder}/approve pasa drafted a approved, es idempotente y responde 409 fuera de estado', async () => {
  const url = '/api/pre-construction/reminders/database/approve';
  const pending = await call(url, { method: 'POST', body: { intent: workspace.intent } });
  assertProblem(pending, 409, '/problems/conflict');

  fs.writeFileSync(path.join(workspace.artifactsDir, 'database-schema.md'), '# ERD\n', 'utf8');
  const approved = await call(url, { method: 'POST', body: { intent: workspace.intent } });
  assert.equal(approved.statusCode, 200);
  assert.equal(JSON.parse(approved.body).configuration.database.status, 'approved');
  const repeated = await call(url, { method: 'POST', body: { intent: workspace.intent } });
  assert.equal(repeated.statusCode, 200);
  assert.equal(JSON.parse(repeated.body).configuration.database.status, 'approved');

  const skipUrl = '/api/pre-construction/reminders/uiMockups/approve';
  await call('/api/pre-construction/reminders/continue', { method: 'POST', body: { intent: workspace.intent } });
  const skipped = await call(skipUrl, { method: 'POST', body: { intent: workspace.intent } });
  assertProblem(skipped, 409, '/problems/conflict');

  const invalidKey = await call('/api/pre-construction/reminders/otro/approve', {
    method: 'POST',
    body: { intent: workspace.intent },
  });
  assertProblem(invalidKey, 400, '/problems/invalid-request');
  const missingIntent = await call(url, { method: 'POST', body: {} });
  assertProblem(missingIntent, 400, '/problems/invalid-request');
  const unknownIntent = await call(url, { method: 'POST', body: { intent: 'no-existe' } });
  assertProblem(unknownIntent, 404, '/problems/not-found');
});

test('GET /api/pre-construction/artifacts devuelve existencia y contenido de los artefactos del intent', async () => {
  const empty = await call(`/api/pre-construction/artifacts?intent=${workspace.intent}`);
  assert.equal(empty.statusCode, 200);
  const emptyBody = JSON.parse(empty.body);
  assert.equal(emptyBody.intent, workspace.intent);
  assert.equal(emptyBody.database.exists, false);
  assert.equal(emptyBody.database.content, null);
  assert.equal(emptyBody.uiMockups.exists, false);

  fs.writeFileSync(path.join(workspace.artifactsDir, 'database-schema.md'), '# ERD\n', 'utf8');
  fs.writeFileSync(path.join(workspace.artifactsDir, 'ui-mockups.md'), '# Mockups\n', 'utf8');
  const full = await call(`/api/pre-construction/artifacts?intent=${workspace.intent}`);
  const body = JSON.parse(full.body);
  assert.equal(body.database.exists, true);
  assert.equal(body.database.content, '# ERD\n');
  assert.equal(body.database.path, 'inception/pre-construction/database-schema.md');
  assert.equal(body.uiMockups.exists, true);
  assert.equal(body.uiMockups.content, '# Mockups\n');
  assert.equal(body.uiMockups.kind, 'ui-mockups');

  assertProblem(await call('/api/pre-construction/artifacts'), 400, '/problems/invalid-request');
  assertProblem(await call('/api/pre-construction/artifacts?intent=no-existe'), 404, '/problems/not-found');
  assertProblem(
    await call(`/api/pre-construction/artifacts?intent=${workspace.intent}`, {
      origin: false,
      headers: { origin: 'http://otro.example' },
    }),
    403,
    '/problems/origin-not-allowed',
  );
});

test('GET /api/pre-construction/events envía snapshot inicial de reminders y artifacts con id de evento', async () => {
  const res = await call(`/api/pre-construction/events?intent=${workspace.intent}`);
  assert.equal(res.statusCode, 200);
  assert.match(String(res.headers['Content-Type']), /text\/event-stream/);
  assert.equal(res.writableEnded, false);

  const events = parseSseEvents(res.chunks);
  const remindersEvent = events.find((entry) => entry.data && entry.data.event === 'reminders');
  const artifactsEvent = events.find((entry) => entry.data && entry.data.event === 'artifacts');
  assert.ok(remindersEvent, 'Falta el evento inicial reminders');
  assert.ok(artifactsEvent, 'Falta el evento inicial artifacts');
  assert.match(String(remindersEvent.id), /^\d+-\d+$/);
  assert.match(String(artifactsEvent.id), /^\d+-\d+$/);
  assert.equal(remindersEvent.data.intent, workspace.intent);
  assert.equal(remindersEvent.data.configuration.database.status, 'pending');
  assert.equal(remindersEvent.data.applicability.database, 'applies');
  assert.equal(remindersEvent.data.prompts.database, DATABASE_PROMPT);
  assert.equal(artifactsEvent.data.artifacts.intent, workspace.intent);
  assert.equal(artifactsEvent.data.artifacts.database.exists, false);
  res.close();
});

test('GET /events ignora Last-Event-ID y siempre reenvía el snapshot actual', async () => {
  const res = await call(`/api/pre-construction/events?intent=${workspace.intent}`, {
    headers: { 'last-event-id': '999999-1' },
  });
  assert.equal(res.statusCode, 200);
  const events = parseSseEvents(res.chunks);
  assert.ok(events.some((entry) => entry.data && entry.data.event === 'reminders'));
  assert.ok(events.some((entry) => entry.data && entry.data.event === 'artifacts'));
  res.close();
});

test('GET /events exige mismo origen y x-viewer-token antes de abrir SSE', async () => {
  const foreign = await call(`/api/pre-construction/events?intent=${workspace.intent}`, {
    origin: false,
    headers: { origin: 'http://otro.example' },
  });
  assertProblem(foreign, 403, '/problems/origin-not-allowed');
  assert.equal(foreign.headers['Content-Type'].startsWith('application/problem+json'), true);
  assert.equal(
    foreign.chunks.some((chunk) => chunk.includes('text/event-stream')),
    false,
  );

  const missingToken = await call(`/api/pre-construction/events?intent=${workspace.intent}`, { token: false });
  assertProblem(missingToken, 403, '/problems/forbidden');
  assert.equal(
    missingToken.chunks.some((chunk) => chunk.includes('text/event-stream')),
    false,
  );
  const invalidToken = await call(`/api/pre-construction/events?intent=${workspace.intent}`, {
    headers: { 'x-viewer-token': 'token-incorrecto' },
  });
  assertProblem(invalidToken, 403, '/problems/forbidden');
  assert.equal(
    invalidToken.chunks.some((chunk) => chunk.includes('text/event-stream')),
    false,
  );

  const missing = await call('/api/pre-construction/events');
  assertProblem(missing, 400, '/problems/invalid-request');
  const notFound = await call('/api/pre-construction/events?intent=no-existe');
  assertProblem(notFound, 404, '/problems/not-found');
});

test('GET /events emite un evento reminders al cambiar la configuración', async () => {
  const res = await call(`/api/pre-construction/events?intent=${workspace.intent}`);
  res.chunks.length = 0;
  const put = await call(`/api/pre-construction/reminders?intent=${workspace.intent}`, {
    method: 'PUT',
    body: { database: { enabled: false } },
  });
  assert.equal(put.statusCode, 200);
  const events = parseSseEvents(res.chunks);
  const remindersEvent = events.find((entry) => entry.data && entry.data.event === 'reminders');
  assert.ok(remindersEvent);
  assert.equal(remindersEvent.data.configuration.database.enabled, false);
  assert.match(String(remindersEvent.id), /^\d+-\d+$/);
  res.close();
});

test('GET /events emite eventos artifacts y reminders al aparecer un artefacto', async () => {
  const res = await call(`/api/pre-construction/events?intent=${workspace.intent}`);
  res.chunks.length = 0;

  fs.writeFileSync(path.join(workspace.artifactsDir, 'database-schema.md'), '# ERD\n', 'utf8');
  remindersService.checkArtifacts(workspace.intent);

  const events = parseSseEvents(res.chunks);
  assert.ok(
    events.some(
      (entry) => entry.data && entry.data.event === 'artifacts' && entry.data.artifacts.database.exists === true,
    ),
  );
  assert.ok(
    events.some(
      (entry) =>
        entry.data && entry.data.event === 'reminders' && entry.data.configuration.database.status === 'drafted',
    ),
  );
  res.close();
});

test('GET /events mantiene la conexión con heartbeat como comentario SSE', async () => {
  const res = await call(`/api/pre-construction/events?intent=${workspace.intent}`);
  res.chunks.length = 0;
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.match(res.chunks.join(''), /: ping/);
  res.close();
});
