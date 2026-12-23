'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const db = require('../../dist/server/infra/db');

function tempDir(t, prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('el repositorio JSON de workspaces guarda, actualiza y ordena por última apertura', (t) => {
  const dir = tempDir(t, 'aidlc-ws-json-');
  const file = path.join(dir, 'viewer.json');
  const store = db.createJsonStore(file);
  assert.deepEqual(store.listWorkspaces(), []);

  store.saveWorkspace({
    path: 'C:/a',
    root: 'C:/a/aidlc',
    name: 'a',
    createdAt: '2026-01-01T00:00:00.000Z',
    lastOpenedAt: '2026-01-02T00:00:00.000Z',
  });
  store.saveWorkspace({
    path: 'C:/b',
    root: 'C:/b/aidlc',
    name: 'b',
    createdAt: '2026-01-01T00:00:00.000Z',
    lastOpenedAt: '2026-01-01T12:00:00.000Z',
  });
  store.saveWorkspace({ path: 'C:/a', root: 'C:/a/aidlc2', name: 'a', lastOpenedAt: '2026-01-03T00:00:00.000Z' });

  const list = store.listWorkspaces();
  assert.equal(list.length, 2);
  assert.equal(list[0].path, 'C:/a');
  assert.equal(list[0].root, 'C:/a/aidlc2');
  assert.equal(list[0].createdAt, '2026-01-01T00:00:00.000Z');
  assert.equal(list[0].lastOpenedAt, '2026-01-03T00:00:00.000Z');
  assert.equal(store.listWorkspaces().length, 2);

  const reopened = db.createJsonStore(file);
  assert.equal(reopened.listWorkspaces().length, 2);
});

test('el repositorio JSON tolera un registro de workspaces corrupto', (t) => {
  const dir = tempDir(t, 'aidlc-ws-json-bad-');
  const file = path.join(dir, 'viewer.json');
  fs.writeFileSync(file, JSON.stringify({ 'workspaces.registry': '{roto' }), 'utf8');
  const store = db.createJsonStore(file);
  assert.deepEqual(store.listWorkspaces(), []);
});

test('el repositorio SQLite de workspaces guarda, actualiza y persiste', (t) => {
  if (!db.sqliteAvailable) {
    t.skip('node:sqlite no está disponible');
    return;
  }
  const dir = tempDir(t, 'aidlc-ws-sqlite-');
  const file = path.join(dir, 'viewer.db');
  const store = db.createSqliteStore(file);
  t.after(() => store.close());
  assert.deepEqual(store.listWorkspaces(), []);

  store.saveWorkspace({
    path: 'C:/a',
    root: 'C:/a/aidlc',
    name: 'a',
    createdAt: '2026-01-01T00:00:00.000Z',
    lastOpenedAt: '2026-01-02T00:00:00.000Z',
  });
  store.saveWorkspace({
    path: 'C:/b',
    root: 'C:/b/aidlc',
    name: 'b',
    createdAt: '2026-01-01T00:00:00.000Z',
    lastOpenedAt: '2026-01-01T12:00:00.000Z',
  });
  store.saveWorkspace({
    path: 'C:/a',
    root: 'C:/a/aidlc2',
    name: 'a',
    createdAt: '2026-02-01T00:00:00.000Z',
    lastOpenedAt: '2026-01-03T00:00:00.000Z',
  });

  const list = store.listWorkspaces();
  assert.equal(list.length, 2);
  assert.equal(list[0].path, 'C:/a');
  assert.equal(list[0].root, 'C:/a/aidlc2');
  assert.equal(list[0].createdAt, '2026-01-01T00:00:00.000Z');
  assert.equal(list[0].lastOpenedAt, '2026-01-03T00:00:00.000Z');
  store.close();

  const reopened = db.createSqliteStore(file);
  assert.equal(reopened.listWorkspaces().length, 2);
  reopened.close();
});
