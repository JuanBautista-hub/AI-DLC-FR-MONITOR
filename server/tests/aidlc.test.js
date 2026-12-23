'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { after, before, test } = require('node:test');

const { config } = require('../../dist/server/infra/config');
const { intentDetail, listIntents } = require('../../dist/server/services/aidlc');

let root;
let originalRoot;

before(() => {
  originalRoot = config.root;
  root = fs.mkdtempSync(path.join(__dirname, '.tmp-aidlc-pipeline-timing-'));
  config.root = root;
});

after(() => {
  config.root = originalRoot;
  fs.rmSync(root, { recursive: true, force: true });
});

test('incluye marcas temporales antiguas y conserva el contexto de la misma fila del archivo', () => {
  const intentPath = path.join(root, 'spaces', 'default', 'intents', '202612-test');
  const auditDir = path.join(intentPath, 'audit');
  fs.mkdirSync(auditDir, { recursive: true });
  fs.writeFileSync(
    path.join(intentPath, 'aidlc-state.md'),
    [
      '# AI-DLC State Tracking',
      '',
      '## Project Information',
      '- **Status**: In Progress',
      '',
      '## Phase Progress',
      '- **Construction**: Active',
      '',
      '### CONSTRUCTION PHASE',
      '- [-] code-generation — EXECUTE',
      '',
    ].join('\n'),
  );

  const entries = [
    auditEntry('2026-12-11T10:00:00Z', 'WORKFLOW_STARTED'),
    auditEntry('2026-12-11T10:01:00Z', 'STAGE_STARTED', { Phase: 'construction', Stage: 'code-generation' }),
    auditEntry('2026-12-11T10:02:00Z', 'ARTIFACT_UPDATED', {
      Phase: 'construction',
      Stage: 'code-generation',
      Unit: 'u1-demo',
      File: 'aidlc/spaces/default/intents/demo/output.md',
    }),
    ...Array.from({ length: 405 }, (_, index) =>
      auditEntry(`2026-12-11T10:03:${String(index % 60).padStart(2, '0')}Z`, 'TOOL_USED', { Tool: `tool-${index}` }),
    ),
  ];
  fs.writeFileSync(path.join(auditDir, 'test.md'), `# Audit\n\n${entries.join('\n---\n\n')}`);

  const detail = intentDetail('202612-test');

  assert.ok(detail);
  assert.equal(detail.logs.length, 400);
  assert.equal(detail.workflowOpen, true);
  assert.deepEqual(
    detail.pipelineEvents.slice(0, 3).map((event) => event.event),
    ['WORKFLOW_STARTED', 'STAGE_STARTED', 'ARTIFACT_UPDATED'],
  );
  assert.deepEqual(detail.pipelineEvents[2].fields, {
    Phase: 'construction',
    Stage: 'code-generation',
    Unit: 'u1-demo',
    File: 'aidlc/spaces/default/intents/demo/output.md',
  });
});

test('considera abierto un intent con Status Running', () => {
  const intentPath = path.join(root, 'spaces', 'default', 'intents', '202612-running');
  fs.mkdirSync(path.join(intentPath, 'audit'), { recursive: true });
  fs.writeFileSync(
    path.join(intentPath, 'aidlc-state.md'),
    [
      '# AI-DLC State Tracking',
      '',
      '## Project Information',
      '- **Status**: Running',
      '',
      '## Phase Progress',
      '- **Inception**: Active',
      '',
      '### INCEPTION PHASE',
      '- [-] code-generation — EXECUTE',
      '',
    ].join('\n'),
  );

  const detail = intentDetail('202612-running');

  assert.ok(detail);
  assert.equal(detail.workflowOpen, true);
});

test('resuelve el Bolt de cada unidad desde runtime-graph.json', () => {
  const intentPath = path.join(root, 'spaces', 'default', 'intents', '202612-bolts');
  fs.mkdirSync(path.join(intentPath, 'audit'), { recursive: true });
  fs.mkdirSync(path.join(intentPath, 'construction', 'u1-alpha', 'functional-design'), { recursive: true });
  fs.mkdirSync(path.join(intentPath, 'construction', 'u2-beta', 'functional-design'), { recursive: true });
  fs.writeFileSync(path.join(intentPath, 'construction', 'u1-alpha', 'functional-design', 'spec.md'), '# Spec');
  fs.writeFileSync(
    path.join(intentPath, 'runtime-graph.json'),
    JSON.stringify({ bolt_dag: { batches: [['u1-alpha'], ['u2-beta']] } }),
  );
  fs.writeFileSync(
    path.join(intentPath, 'aidlc-state.md'),
    [
      '# AI-DLC State Tracking',
      '',
      '## Project Information',
      '- **Status**: Running',
      '',
      '## Phase Progress',
      '- **Construction**: Active',
      '',
      '### CONSTRUCTION PHASE',
      '- [-] code-generation — EXECUTE',
      '',
    ].join('\n'),
  );

  const detail = intentDetail('202612-bolts');

  assert.ok(detail);
  assert.deepEqual(
    detail.units.map((unit) => [unit.dir, unit.bolt]),
    [
      ['u1-alpha', 'Bolt 1'],
      ['u2-beta', 'Bolt 2'],
    ],
  );
  assert.equal(detail.units[0].status, 'running');
  assert.equal(detail.units[1].status, 'pending');
});

test('listIntents expone la fase, etapa y unidad actuales para desplegar el árbol', () => {
  const intentsRoot = path.join(root, 'spaces', 'default', 'intents');
  const activePath = path.join(intentsRoot, '202612-live-active');
  const otherPath = path.join(intentsRoot, '202612-live-other');
  fs.mkdirSync(path.join(activePath, 'audit'), { recursive: true });
  fs.mkdirSync(path.join(otherPath, 'audit'), { recursive: true });
  fs.writeFileSync(path.join(intentsRoot, 'active-intent'), '202612-live-active');
  fs.writeFileSync(
    path.join(activePath, 'aidlc-state.md'),
    [
      '# AI-DLC State Tracking',
      '',
      '## Project Information',
      '- **Status**: Running',
      '',
      '### CONSTRUCTION PHASE',
      '- [-] code-generation — EXECUTE',
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(activePath, 'audit', 'test.md'),
    [
      '# Audit',
      '',
      auditEntry('2026-12-11T10:00:00Z', 'STAGE_STARTED', { Phase: 'construction', Stage: 'code-generation' }),
      auditEntry('2026-12-11T10:01:00Z', 'ARTIFACT_UPDATED', {
        Phase: 'construction',
        Stage: 'code-generation',
        Unit: 'U1',
      }),
    ].join('\n---\n\n'),
  );
  fs.writeFileSync(
    path.join(otherPath, 'aidlc-state.md'),
    [
      '# AI-DLC State Tracking',
      '',
      '## Project Information',
      '- **Status**: In Progress',
      '',
      '### CONSTRUCTION PHASE',
      '- [-] ci-pipeline — EXECUTE',
      '',
    ].join('\n'),
  );

  const intents = listIntents();
  const active = intents.find((intent) => intent.dirName === '202612-live-active');
  const other = intents.find((intent) => intent.dirName === '202612-live-other');

  assert.equal(active.active, true);
  assert.equal(active.current, 'code-generation');
  assert.equal(active.currentPhase, 'construction');
  assert.equal(active.currentUnit, 'U1');
  assert.equal(other.active, false);
  assert.equal(other.current, 'ci-pipeline');
  assert.equal(other.currentPhase, 'construction');
  assert.equal(other.currentUnit, '');
});

function auditEntry(time, event, fields = {}) {
  const lines = [`## ${event}`, `**Timestamp**: ${time}`, `**Event**: ${event}`];
  for (const [name, value] of Object.entries(fields)) lines.push(`**${name}**: ${value}`);
  return lines.join('\n');
}
