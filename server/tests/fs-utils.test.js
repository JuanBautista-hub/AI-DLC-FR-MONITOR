'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { config } = require('../../dist/server/infra/config');
const utils = require('../../dist/server/lib/fs-utils');

test('el adaptador de archivos lee, enumera y filtra entradas temporales u ocultas', (t) => {
  const root = fs.mkdtempSync(path.join(__dirname, '.fs-utils-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'nested'));
  fs.writeFileSync(path.join(root, 'nested', 'texto.txt'), 'hola');
  fs.writeFileSync(path.join(root, '.oculto'), 'privado');
  fs.writeFileSync(path.join(root, 'borrador.viewer-tmp'), 'temporal');

  const text = path.join(root, 'nested', 'texto.txt');
  assert.equal(utils.readText(text), 'hola');
  assert.equal(utils.readBuffer(text).toString(), 'hola');
  assert.equal(utils.isDir(root), true);
  assert.equal(utils.isFile(text), true);
  assert.equal(utils.statSafe(text).isFile(), true);
  assert.equal(utils.countFiles(root), 2);
  const collected = [];
  utils.collectFiles(root, collected);
  assert.deepEqual(collected, [text]);
});

test('el adaptador rechaza rutas fuera del espacio y tolera archivos inexistentes', () => {
  const missing = path.join(config.root, 'archivo-que-no-existe-78f9.txt');
  assert.equal(utils.readText(missing), null);
  assert.equal(utils.readBuffer(missing), null);
  assert.equal(utils.isDir(missing), false);
  assert.equal(utils.isFile(missing), false);
  assert.equal(utils.statSafe(missing), null);
  assert.deepEqual(utils.listDir(missing), []);
  assert.equal(utils.resolveSafe('../fuera'), null);
  assert.equal(utils.resolveSafe('.privado/archivo.txt'), null);
  assert.equal(utils.resolveSafe(''), config.root);
  assert.equal(utils.expandPath('~'), os.homedir());
  assert.equal(utils.expandPath(''), config.projectRoot);
});
