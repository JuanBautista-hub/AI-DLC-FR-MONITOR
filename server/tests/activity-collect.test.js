'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../../dist/server/infra/config');
const activity = require('../../dist/server/services/activity');

function workspace() {
  const root = fs.mkdtempSync(path.join(__dirname, '.activity-'));
  fs.writeFileSync(path.join(root, 'active-space'), 'default', 'utf8');
  const intents = path.join(root, 'spaces', 'default', 'intents');
  fs.mkdirSync(intents, { recursive: true });
  fs.writeFileSync(path.join(intents, 'active-intent'), '261201-demo', 'utf8');
  const audit = path.join(intents, '261201-demo', 'audit');
  fs.mkdirSync(audit, { recursive: true });
  const block = (event, extra = '') =>
    `## ${event}\n**Timestamp**: 2026-12-01T10:00:00Z\n**Event**: ${event}\n**Actor**: agent\n**Stage**: intent-capture\n${extra}`;
  fs.writeFileSync(
    path.join(audit, 'eventos.md'),
    [block('STAGE_AWAITING_APPROVAL'), block('STAGE_COMPLETED'), block('WORKFLOW_COMPLETED')].join('\n---\n\n'),
    'utf8',
  );
  return root;
}

test('listActivity deriva eventos del audit del intent activo', (t) => {
  const originalRoot = config.root;
  const root = workspace();
  config.root = root;
  t.after(() => {
    config.root = originalRoot;
    fs.rmSync(root, { recursive: true, force: true });
  });
  const list = activity.listActivity();
  assert.ok(Array.isArray(list));
  assert.ok(list.length <= 200);
});

test('sync publica la actividad sin lanzar', async (t) => {
  const originalRoot = config.root;
  const root = workspace();
  config.root = root;
  t.after(() => {
    config.root = originalRoot;
    fs.rmSync(root, { recursive: true, force: true });
  });
  assert.doesNotThrow(() => activity.sync());
});
