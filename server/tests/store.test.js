'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createStore } = require('../../dist/server/services/store');

function memoryStore(initial = {}) {
  let data = { ...initial };
  return createStore({
    load: () => data,
    save: (all) => {
      data = { ...all };
    },
  });
}

test('una aprobación notifica su decisión a quienes esperan y mantiene el resultado', async () => {
  const store = memoryStore();
  const created = store.requestApproval({ id: 'prueba-ciclo', title: 'Decisión' });
  assert.equal(created.status, 'pending');
  const pending = store.waitForDecision(created.id, 1000);
  const decision = store.resolveApproval(created.id, 'approved', 'Conforme', 'persona');
  assert.equal(decision.status, 'approved');
  assert.equal((await pending).comment, 'Conforme');
  assert.equal(store.resolveApproval(created.id, 'rejected').status, 'approved');
  assert.equal((await store.waitForDecision(created.id, 1)).decidedBy, 'persona');
});

test('informar y consultar notificaciones conserva orden y límite', () => {
  const store = memoryStore();
  store.addNotification({ message: 'primera', source: 'test' });
  store.addNotification({ message: 'última', source: 'test' });
  const last = store.recentNotifications(1);
  assert.equal(last.length, 1);
  assert.equal(last[0].message, 'última');
});

test('esperar una aprobación inexistente rechaza con 404 y una espera expira pendiente', async () => {
  const store = memoryStore();
  await assert.rejects(store.waitForDecision('inexistente', 1), { status: 404 });
  const created = store.requestApproval({ id: 'prueba-espera', title: 'Pendiente' });
  assert.equal((await store.waitForDecision(created.id, 1)).status, 'pending');
  assert.equal(store.getApproval('inexistente'), null);
});

test('una aprobación persiste antes de publicarse y se hidrata tras reiniciar', () => {
  let data = {};
  const first = createStore({ load: () => data, save: (all) => (data = { ...all }) });
  first.requestApproval({ id: 'durable', title: 'Duradera', source: 'mcp' });
  first.resolveApproval('durable', 'approved', 'Visto', 'humano');
  const second = createStore({ load: () => data, save: (all) => (data = { ...all }) });
  assert.equal(second.getApproval('durable').status, 'approved');
});

test('si falla la persistencia no se anuncia éxito ni se publica la decisión', () => {
  const store = createStore({
    load: () => ({}),
    save: () => {
      throw new Error('disco lleno');
    },
  });
  assert.throws(() => store.requestApproval({ id: 'x', title: 'X' }), /disco lleno/);
  assert.equal(store.getApproval('x'), null);
});
