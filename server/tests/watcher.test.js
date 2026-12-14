'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

process.env.AIDLC_WATCH_DEBOUNCE_MS = '20';

const { config } = require('../../dist/server/infra/config');
const store = require('../../dist/server/services/store');
const watcher = require('../../dist/server/services/watcher');

function workspace() {
  const root = fs.mkdtempSync(path.join(__dirname, '.watcher-'));
  fs.writeFileSync(path.join(root, 'active-space'), 'default', 'utf8');
  fs.mkdirSync(path.join(root, 'spaces', 'default', 'intents'), { recursive: true });
  fs.mkdirSync(path.join(root, '.aidlc-sessions', 'plan-approval'), { recursive: true });
  return root;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('el watcher publica un cambio al modificar el espacio activo y se detiene', async (t) => {
  const originalRoot = config.root;
  const originalWatched = config.watchEnabled;
  const root = workspace();
  config.root = root;
  config.watchEnabled = true;
  const published = [];
  t.mock.method(store, 'publish', (event) => published.push(event));
  t.after(() => {
    watcher.stop();
    config.root = originalRoot;
    config.watchEnabled = originalWatched;
    fs.rmSync(root, { recursive: true, force: true });
  });

  watcher.start();
  fs.writeFileSync(path.join(root, 'spaces', 'default', 'intents', 'nota.md'), 'cambio', 'utf8');
  await wait(250);
  assert.ok(
    published.some((event) => event.type === 'change'),
    'debe publicar un cambio',
  );

  watcher.stop();
  published.length = 0;
  fs.writeFileSync(path.join(root, 'spaces', 'default', 'intents', 'otra.md'), 'mas', 'utf8');
  await wait(120);
  assert.equal(published.length, 0, 'tras stop no debe publicar');
});

test('reiniciar con la vigilancia desactivada no crea observadores', async (t) => {
  const originalRoot = config.root;
  const originalWatched = config.watchEnabled;
  const root = workspace();
  config.root = root;
  config.watchEnabled = false;
  t.after(() => {
    watcher.stop();
    config.root = originalRoot;
    config.watchEnabled = originalWatched;
    fs.rmSync(root, { recursive: true, force: true });
  });
  assert.doesNotThrow(() => watcher.start());
  assert.doesNotThrow(() => watcher.restart());
  watcher.stop();
});
