'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');

const { config } = require('../../dist/server/infra/config');
const { handle } = require('../../dist/server/routes/routes');
const store = require('../../dist/server/services/store');

function createWorkspace() {
  const root = fs.mkdtempSync(path.join(__dirname, '.spaces-'));
  const addSpace = (space, intent, title) => {
    const intentDir = path.join(root, 'spaces', space, 'intents', intent);
    fs.mkdirSync(path.join(intentDir, 'ideation', 'intent-capture'), { recursive: true });
    fs.mkdirSync(path.join(intentDir, 'audit'), { recursive: true });
    fs.mkdirSync(path.join(root, 'spaces', space, 'codekb', 'repo'), { recursive: true });
    fs.writeFileSync(
      path.join(intentDir, 'aidlc-state.md'),
      [
        '# AI-DLC State Tracking',
        '',
        '## Phase Progress',
        '- **ideation**: Active',
        '',
        '### IDEATION PHASE',
        '- [-] intent-capture — EXECUTE',
        '',
      ].join('\n'),
    );
    fs.writeFileSync(path.join(intentDir, 'ideation', 'intent-capture', 'nota.md'), `# ${title}\n`);
    fs.writeFileSync(path.join(intentDir, 'memory.md'), `# Memory ${title}\n`);
    fs.writeFileSync(
      path.join(intentDir, 'audit', 'audit.md'),
      `## STAGE_STARTED\n**Timestamp**: 2026-12-01T10:00:00Z\n**Event**: STAGE_STARTED\n**Actor**: agent\n**Stage**: intent-capture\n`,
    );
    fs.writeFileSync(path.join(root, 'spaces', space, 'codekb', 'repo', 'doc.md'), `# CodeKB ${title}\n`);
    fs.mkdirSync(path.join(intentDir, 'inception', 'pre-construction'), { recursive: true });
    fs.writeFileSync(
      path.join(intentDir, 'inception', 'pre-construction', 'database-schema.md'),
      `# Database ${title}\n`,
    );
    fs.writeFileSync(path.join(root, 'spaces', space, 'intents', 'active-intent'), intent);
  };
  addSpace('default', '261201-default', 'Default');
  addSpace('alpha', '261202-alpha', 'Alpha');
  fs.writeFileSync(path.join(root, 'active-space'), 'default', 'utf8');
  return root;
}

async function request(url, method = 'GET', body = '', headers = {}) {
  const req = Readable.from(body ? [Buffer.from(body)] : []);
  req.url = url;
  req.method = method;
  req.headers = {
    host: `localhost:${config.port}`,
    'x-viewer-token': config.token,
    ...headers,
  };
  const res = Object.assign({
    headersSent: false,
    chunks: [],
    writeHead(status, responseHeaders) {
      this.statusCode = status;
      this.headers = responseHeaders;
      this.headersSent = true;
    },
    write(chunk) {
      this.chunks.push(String(chunk));
      return true;
    },
    end(payload) {
      if (payload != null) this.body = payload;
    },
    on() {
      return this;
    },
  });
  await handle(req, res);
  return res;
}

function json(res) {
  return JSON.parse(String(res.body));
}

test('GET /api/spaces lista spaces y marca default', async (t) => {
  const originalRoot = config.root;
  const originalProject = config.projectRoot;
  const root = createWorkspace();
  fs.mkdirSync(path.join(root, 'spaces', '.oculto'), { recursive: true });
  fs.mkdirSync(path.join(root, 'spaces', 'beta'), { recursive: true });
  config.root = root;
  config.projectRoot = root;
  t.after(() => {
    config.root = originalRoot;
    config.projectRoot = originalProject;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const res = await request('/api/spaces');
  assert.equal(res.statusCode, 200);
  assert.deepEqual(json(res), {
    spaces: [
      { name: 'default', default: true },
      { name: 'alpha', default: false },
      { name: 'beta', default: false },
    ],
    default: 'default',
  });
});

test('overview, intent, stage y CodeKB se aíslan por space y rechazan traversal', async (t) => {
  const originalRoot = config.root;
  const originalProject = config.projectRoot;
  const root = createWorkspace();
  config.root = root;
  config.projectRoot = root;
  t.after(() => {
    config.root = originalRoot;
    config.projectRoot = originalProject;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const defaultOverview = json(await request('/api/overview?space=default'));
  assert.equal(defaultOverview.space, 'default');
  assert.deepEqual(
    defaultOverview.intents.map((intent) => intent.dirName),
    ['261201-default'],
  );

  const alphaOverview = json(await request('/api/overview?space=alpha'));
  assert.equal(alphaOverview.space, 'alpha');
  assert.deepEqual(
    alphaOverview.intents.map((intent) => intent.dirName),
    ['261202-alpha'],
  );

  const alphaIntent = await request('/api/intent?name=261202-alpha&space=alpha');
  assert.equal(alphaIntent.statusCode, 200);
  assert.equal(json(alphaIntent).slug, 'alpha');

  const alphaStage = await request('/api/stage?intent=261202-alpha&phase=ideation&stage=intent-capture&space=alpha');
  assert.equal(alphaStage.statusCode, 200);
  assert.match(json(alphaStage).files[0].name, /nota\.md$/);

  const alphaCodekb = await request('/api/codekb?space=alpha');
  assert.equal(alphaCodekb.statusCode, 200);
  assert.equal(json(alphaCodekb).space, 'alpha');
  assert.equal(json(alphaCodekb).projects.length, 1);
  assert.equal(json(alphaCodekb).projects[0].documents[0].path, 'doc.md');

  const alphaActivity = await request('/api/activity?space=alpha');
  assert.equal(alphaActivity.statusCode, 200);
  assert.equal(json(alphaActivity)[0].stage, 'intent-capture');

  const alphaArtifacts = await request('/api/pre-construction/artifacts?space=alpha&intent=261202-alpha');
  assert.equal(alphaArtifacts.statusCode, 200);
  assert.match(json(alphaArtifacts).database.content, /Database Alpha/);
  const wrongArtifacts = await request('/api/pre-construction/artifacts?space=alpha&intent=261201-default');
  assert.equal(wrongArtifacts.statusCode, 404);

  for (const bad of ['..', '../alpha', 'alpha%2Fbeta', 'alpha%5Cbeta', 'no-existe']) {
    const response = await request(`/api/overview?space=${bad}`);
    assert.ok([400, 404].includes(response.statusCode), `${bad} debe rechazarse`);
    assert.match(String(response.headers['Content-Type']), /^application\/problem\+json/);
  }
});

test('las rutas de archivo respetan el space y la protección de memory.md y audit', async (t) => {
  const originalRoot = config.root;
  const originalProject = config.projectRoot;
  const root = createWorkspace();
  config.root = root;
  config.projectRoot = root;
  t.after(() => {
    config.root = originalRoot;
    config.projectRoot = originalProject;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const memory = await request(
    `/api/file?path=${encodeURIComponent('spaces/alpha/intents/261202-alpha/memory.md')}&space=alpha`,
  );
  assert.equal(memory.statusCode, 200);
  assert.equal(json(memory).editable, false);

  const wrongSpace = await request(
    `/api/file?path=${encodeURIComponent('spaces/default/intents/261201-default/memory.md')}&space=alpha`,
  );
  assert.equal(wrongSpace.statusCode, 400);
  assert.match(String(wrongSpace.headers['Content-Type']), /^application\/problem\+json/);

  const audit = await request(
    `/api/file?path=${encodeURIComponent('spaces/alpha/intents/261202-alpha/audit/audit.md')}&space=alpha`,
  );
  assert.equal(audit.statusCode, 200);

  const configFile = await request(
    `/api/file?path=${encodeURIComponent('spaces/alpha/intents/261202-alpha/memory.md')}&space=alpha`,
    'PUT',
    JSON.stringify({ content: 'cambio', baseMtime: 1 }),
  );
  assert.equal(configFile.statusCode, 403);
});

test('los suscriptores SSE filtran eventos por space', (t) => {
  const makeResponse = () => {
    const response = Object.assign(new (require('node:events').EventEmitter)(), {
      messages: [],
      writeHead() {},
      write(chunk) {
        this.messages.push(String(chunk));
      },
    });
    return response;
  };
  const alpha = makeResponse();
  const beta = makeResponse();
  store.subscribe(alpha, 'alpha');
  store.subscribe(beta, 'beta');
  t.after(() => {
    alpha.emit('close');
    beta.emit('close');
  });

  alpha.messages.length = 0;
  beta.messages.length = 0;
  store.publish({ type: 'change', space: 'alpha' });
  store.publish({ type: 'change', space: 'beta' });
  assert.match(alpha.messages.join(''), /"space":"alpha"/);
  assert.doesNotMatch(alpha.messages.join(''), /"space":"beta"/);
  assert.match(beta.messages.join(''), /"space":"beta"/);
  assert.doesNotMatch(beta.messages.join(''), /"space":"alpha"/);
});
