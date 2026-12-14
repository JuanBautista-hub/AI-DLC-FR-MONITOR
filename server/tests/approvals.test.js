'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const approvals = require('../../dist/server/services/approvals');

test('workspace scope includes every intent while a named scope matches exactly', () => {
  assert.equal(approvals.inScope('intent-a', 'workspace'), true);
  assert.equal(approvals.inScope('intent-a', ''), true);
  assert.equal(approvals.inScope('intent-a', ' intent-a '), true);
  assert.equal(approvals.inScope('intent-a', 'intent-b'), false);
  assert.deepEqual(approvals.filterByScope([{ intent: 'a' }, { intent: 'b' }], 'a'), [{ intent: 'a' }]);
  assert.deepEqual(approvals.filterByScope(null, 'a'), []);
});

test('public helpers expose a stable plan-approval directory and workspace default', () => {
  assert.equal(approvals.WORKSPACE_SCOPE, 'workspace');
  assert.match(approvals.planDir(), /\.aidlc-sessions[\\/]plan-approval$/);
  assert.ok(Array.isArray(approvals.listIntentNames()));
});
