import { Given, Then, When } from '@cucumber/cucumber';

import { handle } from '../../server/routes/routes.js';

interface EntryScenarioState {
  request?: { url: string; method: string; headers: Record<string, string> };
  response?: { status: number; headers: Record<string, string>; body: string };
}

let state: EntryScenarioState = {};

Given('una petición local a la ruta raíz', function () {
  state = { request: { url: '/', method: 'GET', headers: { host: '127.0.0.1:5600' } } };
});

When('el servidor resuelve la página inicial', async function () {
  const request = state.request;
  if (!request) throw new Error('No se preparó una petición a la ruta raíz.');

  const response = { status: 0, headers: {} as Record<string, string>, body: '' };
  const responseWriter = {
    writeHead(status: number, headers: Record<string, string>) {
      response.status = status;
      response.headers = headers;
    },
    end(body = '') {
      response.body = String(body);
    },
  };

  await handle(request, responseWriter as never);
  state.response = response;
});

Then('la respuesta redirige a {string}', function (path: string) {
  if (!state.response) throw new Error('El servidor no devolvió una respuesta.');
  if (state.response.status !== 302 || state.response.headers['Location'] !== path) {
    throw new Error(
      `Se esperaba 302 a ${path}; llegó ${state.response.status} a ${state.response.headers['Location'] || '(sin destino)'}.`,
    );
  }
});
