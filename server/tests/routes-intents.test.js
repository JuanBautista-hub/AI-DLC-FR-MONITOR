'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { handle } = require('../../dist/server/routes/routes');

test('la ruta raíz redirige a la vista Angular de Intents', async () => {
  const response = { status: 0, headers: {}, body: '' };
  const res = {
    writeHead(status, headers) {
      response.status = status;
      response.headers = headers;
    },
    end(body = '') {
      response.body = String(body);
    },
  };

  await handle({ url: '/', method: 'GET', headers: { host: '127.0.0.1:5600' } }, res);

  assert.equal(response.status, 302);
  assert.equal(response.headers.Location, '/app/intents');
});

test('/index.html también redirige a la vista Angular de Intents', async () => {
  const response = { status: 0, headers: {}, body: '' };
  const res = {
    writeHead(status, headers) {
      response.status = status;
      response.headers = headers;
    },
    end(body = '') {
      response.body = String(body);
    },
  };

  await handle({ url: '/index.html', method: 'GET', headers: { host: '127.0.0.1:5600' } }, res);

  assert.equal(response.status, 302);
  assert.equal(response.headers.Location, '/app/intents');
});

test('/legacy abre la página principal del visor legado', async () => {
  const response = { status: 0, headers: {}, body: '' };
  const res = {
    writeHead(status, headers) {
      response.status = status;
      response.headers = headers;
    },
    end(body = '') {
      response.body = String(body);
    },
  };
  await handle({ url: '/legacy', method: 'GET', headers: { host: '127.0.0.1:5600' } }, res);
  assert.equal(response.status, 200);
  assert.match(response.headers['Content-Type'], /text\/html/);
  assert.match(response.body, /<html/i);
});
