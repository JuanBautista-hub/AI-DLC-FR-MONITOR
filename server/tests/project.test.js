'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { browseData } = require('../../dist/server/services/project');
const { config } = require('../../dist/server/infra/config');

test('explora la raíz de proyecto activa y devuelve carpetas navegables', () => {
  const listing = browseData(config.projectRoot);
  assert.equal(listing.path, config.projectRoot);
  assert.ok(Array.isArray(listing.dirs));
  assert.ok(listing.dirs.every((dir) => typeof dir.path === 'string' && typeof dir.name === 'string'));
});

test('rechaza rutas que no existen', () => {
  assert.throws(() => browseData('Z:/ruta-que-no-existe-para-test'), /no existe/i);
});
