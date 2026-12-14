'use strict';

const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const test = require('node:test');
const store = require('../../dist/server/services/store');

test('la sincronización repetida solo emite eventos cuando cambian las aprobaciones', () => {
  const response = new EventEmitter();
  const messages = [];
  response.writeHead = () => {};
  response.write = (chunk) => messages.push(chunk);
  store.subscribe(response);
  try {
    const source = 'test-sync-externo';
    const item = { id: 'test-sync-1', title: 'Revisión', choices: ['Approve', 'Request Changes'] };
    store.syncExternal(source, [item]);
    const afterFirst = messages.length;
    const createdAt = store.getApproval(item.id).createdAt;
    assert.deepEqual(store.getApproval(item.id).options, ['Approve', 'Request Changes']);
    store.syncExternal(source, [item]);
    assert.equal(messages.length, afterFirst);
    assert.equal(store.getApproval(item.id).createdAt, createdAt);
    store.syncExternal(source, [{ ...item, title: 'Revisión actualizada' }]);
    assert.equal(messages.length, afterFirst + 1);
    store.syncExternal(source, []);
    assert.equal(messages.length, afterFirst + 2);
    store.syncExternal(source, []);
    assert.equal(messages.length, afterFirst + 2);
  } finally {
    response.emit('close');
  }
});
