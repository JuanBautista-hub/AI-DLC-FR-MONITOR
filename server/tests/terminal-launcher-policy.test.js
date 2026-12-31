'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const policy = require('../../dist/server/services/terminal-launcher-policy');

test('acepta los cuatro lanzadores permitidos exactos', () => {
  for (const command of ['', 'opencode', 'claude', 'kiro-cli']) {
    const decision = policy.validateLauncher(command);
    assert.equal(decision.ok, true, command);
    assert.equal(decision.command, command);
  }
  assert.deepEqual(policy.ALLOWED_LAUNCHERS, ['', 'opencode', 'claude', 'kiro-cli']);
});

test('rechaza mayúsculas distintas y caracteres adicionales sin recortar', () => {
  for (const command of ['OpenCode', 'Claude', 'KIRO-CLI', 'claude; algo', 'opencode --help', ' opencode ', '   ']) {
    const decision = policy.validateLauncher(command);
    assert.equal(decision.ok, false, command);
  }
});

test('rechaza valores que no son cadena', () => {
  for (const value of [123, true, { command: 'opencode' }, ['opencode']]) {
    assert.equal(policy.validateLauncher(value).ok, false, JSON.stringify(value));
  }
});

test('normaliza comando ausente o nulo a cadena vacía', () => {
  assert.equal(policy.normalizeCommand(undefined), '');
  assert.equal(policy.normalizeCommand(null), '');
  assert.equal(policy.normalizeCommand('opencode'), 'opencode');
  assert.equal(policy.normalizeCommand(' opencode '), ' opencode ');
  assert.equal(policy.validateLauncher(undefined).ok, true);
  assert.equal(policy.validateLauncher(undefined).command, '');
  assert.equal(policy.validateLauncher(null).ok, true);
});

test('rechaza cadenas vacías con caracteres invisibles o prefijos', () => {
  assert.equal(policy.validateLauncher('opencode\r').ok, false);
  assert.equal(policy.validateLauncher('\topencode').ok, false);
  assert.equal(policy.validateLauncher('opencode ').ok, false);
});
