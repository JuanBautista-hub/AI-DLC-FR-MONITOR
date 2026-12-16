'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createProjectContext } = require('../../dist/server/services/ai-project-context');

test('recupera solo fuentes del intent activo y CodeKB con límites', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewer-context-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (relative, text) => {
    const file = path.join(root, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  write('spaces/default/intents/active-intent', 'actual');
  write('spaces/default/intents/actual/requisitos.md', 'El servicio procesa pagos digitales.');
  write('spaces/default/intents/otro/secreto.md', 'pagos ajenos');
  write('spaces/default/codekb/repo/arquitectura.md', 'Los pagos digitales usan una cola.');
  write('spaces/default/codekb/repo/.env', 'pagos credencial');
  const result = createProjectContext({ root, projectRoot: path.dirname(root) }).search('pagos digitales');
  assert.equal(result.files.length, 2);
  assert.ok(result.files.every((file) => !file.rel.includes('otro') && !file.rel.includes('.env')));
  assert.ok(result.files.every((file) => file.content.length <= 2000));
});

test('sin términos coincidentes no inventa fuentes', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewer-context-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  assert.deepEqual(createProjectContext({ root, projectRoot: root }).search('xyz').files, []);
});
