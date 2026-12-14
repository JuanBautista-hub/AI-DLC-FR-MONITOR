'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { config } = require('../../dist/server/infra/config');
const approvals = require('../../dist/server/services/approvals');

function workspace() {
  const root = fs.mkdtempSync(path.join(__dirname, '.approvals-'));
  fs.writeFileSync(path.join(root, 'active-space'), 'default', 'utf8');
  const intent = path.join(root, 'spaces', 'default', 'intents', '261201-demo');
  fs.mkdirSync(path.join(intent, 'ideation', 'intent-capture'), { recursive: true });
  fs.writeFileSync(path.join(intent, 'ideation', 'intent-capture', 'spec.md'), '# Spec', 'utf8');
  fs.mkdirSync(path.join(intent, 'audit'), { recursive: true });
  fs.writeFileSync(
    path.join(intent, 'aidlc-state.md'),
    '## Phase Progress\n- **ideation**: Active\n\n### IDEATION PHASE\n- [?] intent-capture — EXECUTE\n',
    'utf8',
  );
  fs.mkdirSync(path.join(root, '.aidlc-sessions', 'plan-approval'), { recursive: true });
  fs.writeFileSync(
    path.join(root, '.aidlc-sessions', 'plan-approval', 'ask-1.json'),
    JSON.stringify({
      askId: 'ask-1',
      question: '¿Apruebas el plan?',
      choices: ['Approve', 'Request Changes'],
      targets: [{ targetId: 'stage:code-generation' }],
      shownFrom: { shard: 'aidlc/spaces/default/intents/261201-demo/audit/x.md' },
      issuedAt: '2026-12-01T10:00:00Z',
    }),
    'utf8',
  );
  return root;
}

test('listPending recoge aprobaciones de plan y etapas pendientes', (t) => {
  const originalRoot = config.root;
  const originalProject = config.projectRoot;
  const root = workspace();
  config.root = root;
  config.projectRoot = root;
  t.after(() => {
    config.root = originalRoot;
    config.projectRoot = originalProject;
    fs.rmSync(root, { recursive: true, force: true });
  });

  const items = approvals.listPending();
  assert.ok(items.length >= 2);
  assert.ok(items.some((i) => i.kind === 'plan-approval'));
  assert.ok(items.some((i) => i.kind === 'stage-approval' && i.stage === 'intent-capture'));
  assert.equal(approvals.planDir(), path.join(root, '.aidlc-sessions', 'plan-approval'));
});

test('listPending recoge preguntas abiertas del ledger', (t) => {
  const originalRoot = config.root;
  const originalProject = config.projectRoot;
  const root = workspace();
  config.root = root;
  config.projectRoot = root;
  t.after(() => {
    config.root = originalRoot;
    config.projectRoot = originalProject;
    fs.rmSync(root, { recursive: true, force: true });
  });
  const rel = ['spaces', 'default', 'intents', '261201-demo', 'audit'].join('/');
  const hash = crypto.createHash('sha256').update(rel, 'utf8').digest('hex').slice(0, 16);
  fs.writeFileSync(
    path.join(root, '.aidlc-sessions', 'plan-approval', `open-questions-${hash}.json`),
    JSON.stringify({
      questions: [{ id: 'q1', stage: 'intent-capture', type: 'question', unit: '', askedAt: '2026-12-01T09:00:00Z' }],
    }),
    'utf8',
  );
  const items = approvals.listPending();
  assert.ok(items.some((i) => i.id === 'aidlc-q-q1'));
});
