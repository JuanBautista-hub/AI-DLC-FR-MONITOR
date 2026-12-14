'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { readBody, problemBody, sameOrigin, trustedLocal } = require('../../dist/server/lib/http');
const { config } = require('../../dist/server/infra/config');

test('el cuerpo HTTP se devuelve como texto UTF-8 y respeta el límite', async () => {
  assert.equal(await readBody(Readable.from([Buffer.from('ámbito')]), 100), 'ámbito');
  const tooLarge = Readable.from([Buffer.from('demasiado grande')]);
  await assert.rejects(readBody(tooLarge, 2), /cuerpo muy grande/);
});

test('problem details conserva campos seguros y omite campos vacíos', () => {
  assert.deepEqual(problemBody(400, { title: 'Inválido', detail: 'Dato inválido' }), {
    type: 'about:blank',
    title: 'Inválido',
    status: 400,
    detail: 'Dato inválido',
  });
  assert.deepEqual(problemBody(500, null), { type: 'about:blank', title: 'Error', status: 500 });
});

test('el origen requiere host local y solo la petición sin Origin es local confiable', () => {
  const host = `localhost:${config.port}`;
  assert.equal(sameOrigin({ headers: { host, origin: `http://${host}` } }), true);
  assert.equal(trustedLocal({ headers: { host } }), true);
  assert.equal(trustedLocal({ headers: { host, origin: `http://${host}` } }), false);
  assert.equal(sameOrigin({ headers: { host, origin: 'http://otro.example' } }), false);
  assert.equal(sameOrigin({ headers: { host: 'otro.example' } }), false);
});
