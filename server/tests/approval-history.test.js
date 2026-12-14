'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const history = require('../../dist/server/services/approval-history');

test('construye decisiones de preguntas y puertas sin duplicarlas', () => {
  const decisions = history.toApprovalDecisions(
    [
      {
        event: 'DECISION_RECORDED',
        time: '2026-01-01',
        fields: { Stage: 'code-generation', Decision: '¿Aprobar?', 'Question Type': 'gate', Unit: 'U1' },
      },
      {
        event: 'QUESTION_ANSWERED',
        time: '2026-01-02',
        fields: { Stage: 'code-generation', Details: 'Approve', Unit: 'U1' },
      },
      { event: 'GATE_APPROVED', time: '2026-01-03', fields: { Stage: 'code-generation', Unit: 'U1' } },
    ],
    'intent-a',
  );
  assert.equal(decisions.length, 1);
  assert.equal(decisions[0].title, '¿Aprobar?');
  assert.equal(decisions[0].decidedAt, '2026-01-03');
  assert.equal(decisions[0].intent, 'intent-a');
});

test('omite reaperturas del motor y clasifica solicitud de cambios como rechazo', () => {
  const decisions = history.toApprovalDecisions([
    { event: 'GATE_REJECTED', time: '1', fields: { Stage: 'test', Reopen: 'jump' } },
    { event: 'GATE_REJECTED', time: '2', fields: { Stage: 'test', Reopen: 'change' } },
  ]);
  assert.equal(decisions.length, 1);
  assert.equal(decisions[0].status, 'rejected');
});

test('agrega, deduplica y pagina decisiones de varios intents', () => {
  const decisions = history.aggregateApprovalDecisions([
    {
      intent: 'a',
      entries: [{ event: 'QUESTION_ANSWERED', time: '2026-02-01', fields: { Stage: 'one', 'Person Reply': 'Accept' } }],
    },
    { intent: 'b', entries: [{ event: 'PLAN_APPROVAL_RECORDED', time: '2026-02-02', fields: { Stage: 'two' } }] },
  ]);
  assert.equal(decisions.length, 2);
  assert.deepEqual(history.paginateApprovalDecisions(decisions, 1, 1), { approvals: [decisions[1]], total: 2 });
  assert.equal(history.paginateApprovalDecisions(decisions, -1, -4).total, 2);
});

test('traduce confirmación de resumen y títulos de puerta', () => {
  const decisions = history.toApprovalDecisions([
    {
      event: 'SUMMARY_CONFIRMATION_RECORDED',
      time: '2026-03-01',
      fields: { Stage: 'review', Unit: 'U2', Details: 'rechazar cambios' },
    },
    { event: 'GATE_APPROVED', time: '2026-03-02', fields: { Stage: 'deploy' } },
  ]);
  assert.equal(decisions[1].title, 'Confirmación del resumen: review · U2');
  assert.equal(decisions[1].status, 'rejected');
  assert.equal(decisions[0].title, 'Aprobación de etapa: deploy');
});
