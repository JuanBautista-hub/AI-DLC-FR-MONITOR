'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createServer } = require('../../dist/server/app');

test('el servidor Express conserva redirección y errores seguros', async (t) => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const request = (path, headers = {}) =>
    new Promise((resolve, reject) => {
      http
        .get({ host: '127.0.0.1', port: server.address().port, path, headers }, (response) => {
          let body = '';
          response.setEncoding('utf8');
          response.on('data', (chunk) => {
            body += chunk;
          });
          response.on('end', () => resolve({ response, body }));
        })
        .on('error', reject);
    });

  const home = await request('/');
  assert.equal(home.response.statusCode, 302);
  assert.equal(home.response.headers.location, '/app/intents');
  assert.equal(home.response.headers['x-powered-by'], undefined);

  const missing = await request('/no-existe');
  assert.equal(missing.response.statusCode, 404);
  assert.match(missing.response.headers['content-type'], /^application\/problem\+json/);
  assert.equal(JSON.parse(missing.body).status, 404);

  const denied = await request('/api/fs', { host: 'example.invalid' });
  assert.equal(denied.response.statusCode, 403);
  assert.match(denied.response.headers['content-type'], /^application\/problem\+json/);
});
