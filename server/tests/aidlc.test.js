'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { after, before, test } = require('node:test');

const { config } = require('../../dist/server/infra/config');
const { intentDetail } = require('../../dist/server/services/aidlc');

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

function auditEntry(time, event, fields = {}) {
  const lines = [`## ${event}`, `**Timestamp**: ${time}`, `**Event**: ${event}`];
  for (const [name, value] of Object.entries(fields)) lines.push(`**${name}**: ${value}`);
  return lines.join('\n');
}
