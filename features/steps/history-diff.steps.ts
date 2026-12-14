import assert from 'node:assert/strict';
import { After, Given, Then, When } from '@cucumber/cucumber';

const { fixture, serve, base, target } = require('../../server/tests/history-fixture');

function calculate(before: string, after: string) {
  return require('../../src/app/workspace/models/artifact-history.models').calculateDiff(
    before,
    after,
    'base',
    'objetivo',
  );
}

Given('un repositorio U4 con dos artefactos versionados y un borrador local', async function () {
  const { handle } = require('../../server/routes/routes.ts');
  const { config } = require('../../server/infra/config.ts');
  const register = (fn: () => unknown) => (this.historyCleanup ??= []).push(fn);
  this.repo = fixture(register);
  this.historyRequest = await serve(handle, config, this.repo.root, register);
});

After(async function () {
  for (const cleanup of (this.historyCleanup ?? []).reverse()) await cleanup();
});

When(/^consulto el historial U4 (de la base|del borrador)$/, async function (artifact: string) {
  this.historyResponse = await this.historyRequest('history', {
    path: artifact === 'de la base' ? base : 'aidlc/sin-historial.md',
  });
});

Then('recibo las dos versiones de la base de más reciente a más antigua', async function () {
  assert.equal(this.historyResponse.status, 200);
  const { versions } = await this.historyResponse.json();
  assert.deepEqual(
    versions.map(({ id }: { id: string }) => id),
    [this.repo.third, this.repo.first],
  );
});

Then('recibo un historial U4 vacío', async function () {
  assert.equal(this.historyResponse.status, 200);
  assert.deepEqual((await this.historyResponse.json()).versions, []);
});

When(/^consulto U4 con (ruta|revisión) inválida$/, async function (entry: string) {
  this.historyResponse =
    entry === 'ruta'
      ? await this.historyRequest('history', { path: 'fuera.md' })
      : await this.historyRequest('content', { path: base, revision: 'HEAD' });
});

Then('recibo un problema U4 de estado {int}', async function (status: number) {
  assert.equal(this.historyResponse.status, status);
  assert.match(this.historyResponse.headers.get('content-type'), /^application\/problem\+json/);
  assert.equal((await this.historyResponse.json()).status, status);
});

When('comparo U4 la revisión inicial de la base y la del objetivo', async function () {
  const read = async (path: string, revision: string) => {
    const response = await this.historyRequest('content', { path, revision });
    assert.equal(response.status, 200);
    return (await response.json()).content;
  };
  this.historyDiff = calculate(await read(base, this.repo.first), await read(target, this.repo.second));
});

Then('el diff U4 elimina {string} y añade {string}', function (removed: string, added: string) {
  assert.deepEqual(this.historyDiff.hunks, [
    { type: 'remove', lines: [removed] },
    { type: 'add', lines: [added] },
  ]);
});

When('calculo un diff U4 con {int} líneas añadidas', function (lines: number) {
  this.historyDiff = calculate('', 'línea\n'.repeat(lines));
});

Then('se muestran exactamente {int} líneas U4 de {int}', function (visible: number, total: number) {
  assert.equal(this.historyDiff.totalLines, total);
  assert.equal(this.historyDiff.truncated, true);
  assert.equal(this.historyDiff.hunks[0].lines.length, visible);
});

When('comparo U4 el mismo contenido', function () {
  this.historyDiff = calculate('# Nota\n', '# Nota\n');
});

Then('el diff U4 no contiene diferencias', function () {
  assert.equal(this.historyDiff.totalLines, 0);
  assert.deepEqual(this.historyDiff.hunks, []);
});
