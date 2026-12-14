'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const activity = require('../../dist/server/services/activity');

test('traduce entradas válidas, resuelve el actor más específico y omite entradas ilegibles', () => {
  assert.equal(activity.toActivityEvent(null), null);
  assert.equal(activity.toActivityEvent({ time: 'bad', event: 'X' }), null);
  const item = activity.toActivityEvent(
    {
      time: '2026-01-01T00:00:00Z',
      event: 'STAGE_COMPLETED',
      fields: { Stage: 'tests', 'Agent Type': 'quality' },
      actor: 'human',
    },
    4,
  );
  assert.equal(item.id, '2026-01-01T00:00:00Z~STAGE_COMPLETED~4');
  assert.equal(item.actor, 'quality');
  assert.equal(item.stage, 'tests');
});

test('ordena cronológicamente descendente sin mutar la entrada y admite lista vacía', () => {
  const entries = [
    { time: '2026-01-01T00:00:00Z', event: 'ONE' },
    { time: '2026-01-03T00:00:00Z', event: 'THREE' },
    { time: '2026-01-02T00:00:00Z', event: 'TWO' },
    { time: '', event: 'INVALID' },
  ];
  assert.deepEqual(
    activity.toActivityEvents(entries).map((event) => event.event),
    ['THREE', 'TWO', 'ONE'],
  );
  assert.equal(activity.toActivityEvents(null).length, 0);
  assert.equal(entries[0].event, 'ONE');
});
