'use strict';

// Pruebas unitarias de los helpers puros de la suite E2E (sin red ni navegador).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const environment = require('./environment.ts');
const prerequisites = require('./prerequisites.ts');
const fixture = require('./fixture.ts');

test('puerto por defecto de la suite E2E es 5617', () => {
  assert.equal(environment.resolveE2EPort(undefined), 5617);
  const resolved = environment.resolveEnvironment({});
  assert.equal(resolved.port, 5617);
  assert.equal(resolved.baseUrl, 'http://127.0.0.1:5617');
  assert.equal(resolved.browserChannel, 'chrome');
  assert.equal(resolved.headless, true);
  assert.equal(resolved.serverStartTimeoutMs, 180000);
  assert.equal(resolved.actionTimeoutMs, 15000);
});

test('acepta un puerto local personalizado válido', () => {
  assert.equal(environment.resolveE2EPort('6123'), 6123);
  const resolved = environment.resolveEnvironment({ E2E_PORT: '6123' });
  assert.equal(resolved.port, 6123);
  assert.equal(resolved.baseUrl, 'http://127.0.0.1:6123');
});

test('rechaza E2E_PORT inválido: 0, 70000, texto, vacío y no enteros', () => {
  for (const invalid of ['0', '70000', 'texto', '', '1023', '65536', '12.5', '-5']) {
    assert.throws(
      () => environment.resolveE2EPort(invalid),
      /E2E_PORT/,
      `debe rechazar E2E_PORT=${JSON.stringify(invalid)}`,
    );
  }
  assert.throws(() => environment.resolveEnvironment({ E2E_PORT: '' }), /E2E_PORT/);
});

test('canal de navegador por defecto es chrome', () => {
  assert.equal(environment.resolveBrowserChannel(undefined), 'chrome');
  assert.equal(environment.resolveEnvironment({}).browserChannel, 'chrome');
  assert.equal(environment.browserChannelLabel('chrome'), 'Chrome');
});

test('acepta msedge como canal válido de Edge', () => {
  assert.equal(environment.resolveBrowserChannel('msedge'), 'msedge');
  assert.equal(environment.resolveEnvironment({ E2E_BROWSER_CHANNEL: 'msedge' }).browserChannel, 'msedge');
  assert.equal(environment.browserChannelLabel('msedge'), 'Edge');
});

test('un canal inválido cae a chrome sin lanzar error', () => {
  assert.equal(environment.resolveBrowserChannel('firefox'), 'chrome');
  assert.equal(environment.resolveBrowserChannel(''), 'chrome');
  assert.equal(environment.resolveEnvironment({ E2E_BROWSER_CHANNEL: 'webkit' }).browserChannel, 'chrome');
});

test('missing-browser produce mensaje en español con navegador y acción recomendada', () => {
  const env = environment.resolveEnvironment({});
  const check = prerequisites.buildPrerequisiteCheck({
    environment: env,
    browserAvailable: false,
    serverReachable: true,
  });
  assert.equal(check.status, 'missing-browser');
  assert.equal(check.browserAvailable, false);
  assert.equal(check.serverReachable, true);
  assert.equal(check.browserChannel, 'chrome');
  assert.equal(check.serverUrl, 'http://127.0.0.1:5617');
  assert.ok(check.message);
  assert.match(check.message, /Chrome/);
  assert.match(check.message, /Instala/);
  assert.match(check.message, /E2E_BROWSER_CHANNEL/);
  assert.doesNotMatch(check.message, /[{}]/);
  assert.doesNotMatch(check.message, /Error:|at\s/);

  const edgeCheck = prerequisites.buildPrerequisiteCheck({
    environment: environment.resolveEnvironment({ E2E_BROWSER_CHANNEL: 'msedge' }),
    browserAvailable: false,
    serverReachable: true,
  });
  assert.equal(edgeCheck.status, 'missing-browser');
  assert.match(edgeCheck.message, /Edge/);
});

test('missing-server produce mensaje en español con URL, puerto y acción recomendada', () => {
  const env = environment.resolveEnvironment({ E2E_PORT: '5700' });
  const check = prerequisites.buildPrerequisiteCheck({
    environment: env,
    browserAvailable: true,
    serverReachable: false,
    serverCause: 'el puerto está ocupado',
  });
  assert.equal(check.status, 'missing-server');
  assert.equal(check.browserAvailable, true);
  assert.equal(check.serverReachable, false);
  assert.equal(check.serverUrl, 'http://127.0.0.1:5700');
  assert.ok(check.message);
  assert.match(check.message, /http:\/\/127\.0\.0\.1:5700/);
  assert.match(check.message, /5700/);
  assert.match(check.message, /puerto está ocupado/);
  assert.match(check.message, /Libera el puerto/);
  assert.match(check.message, /E2E_PORT/);
  assert.doesNotMatch(check.message, /[{}]/);
  assert.doesNotMatch(check.message, /Error:|at\s/);
});

test('ok cuando navegador y servidor están disponibles, sin mensaje', () => {
  const env = environment.resolveEnvironment({});
  const check = prerequisites.buildPrerequisiteCheck({
    environment: env,
    browserAvailable: true,
    serverReachable: true,
  });
  assert.equal(check.status, 'ok');
  assert.equal(check.message, null);
  assert.equal(check.browserAvailable, true);
  assert.equal(check.serverReachable, true);
  assert.doesNotThrow(() => prerequisites.assertPrerequisites(check));
  assert.throws(
    () =>
      prerequisites.assertPrerequisites(
        prerequisites.buildPrerequisiteCheck({ environment: env, browserAvailable: false, serverReachable: false }),
      ),
    /http:\/\/127\.0\.0\.1:5617/,
  );
});

test('rutas del fixture y artefacto son las esperadas y no apuntan al aidlc/ real', () => {
  const paths = fixture.resolveFixturePaths();
  const repoRoot = paths.repositoryRoot;
  assert.equal(paths.projectRoot, path.join(repoRoot, 'e2e', 'fixtures', 'project'));
  assert.equal(paths.aidlcRoot, path.join(repoRoot, 'e2e', 'fixtures', 'project', 'aidlc'));
  assert.equal(
    paths.artifactPath,
    'spaces/default/intents/e2e-terminal-fixture/inception/requirements-analysis/requirements.md',
  );
  assert.equal(paths.artifactPath, fixture.artifactPath);
  assert.equal(fixture.intentSlug, 'e2e-terminal-fixture');
  assert.equal(fixture.pendingGateStage, 'requirements-analysis');
  assert.ok(fixture.expectedArtifactSnippet.length > 0);

  const realAidlc = path.join(repoRoot, 'aidlc');
  assert.equal(fixture.isWithinFixture(realAidlc, repoRoot), false);
  assert.equal(fixture.isWithinFixture(paths.aidlcRoot, repoRoot), true);
  assert.equal(fixture.isWithinFixture(paths.artifactFile, repoRoot), true);
  assert.notEqual(path.resolve(paths.aidlcRoot), path.resolve(realAidlc));
  assert.doesNotThrow(() => fixture.assertFixturePathsSafe(repoRoot));
});
