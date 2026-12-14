'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createFileService } = require('../../dist/server/services/file-service');
const { createAiService } = require('../../dist/server/services/ai');

test('el servicio de archivos delega el reemplazo solo para la versión vigente', () => {
  const writes = [];
  const service = createFileService(
    {
      resolve: (name) => (name === 'nota.md' ? '/docs/nota.md' : null),
      stat: () => ({ isFile: () => true, mtimeMs: 12 }),
      replace: (...args) => {
        writes.push(args);
        return 13;
      },
    },
    () => true,
    () => 32,
  );
  const file = service.editablePath('nota.md');
  assert.equal(file, '/docs/nota.md');
  assert.equal(service.editablePath('ausente.md'), null);
  assert.equal(service.save('nota.md', { content: 'nuevo', baseMtime: 11 }).status, 409);
  assert.equal(service.save('nota.md', null).status, 400);
  assert.equal(service.save('ausente.md', { content: 'nuevo', baseMtime: 12 }).status, 403);
  assert.deepEqual(writes, []);
  assert.deepEqual(service.save('nota.md', { content: 'nuevo', baseMtime: 12 }).body, { ok: true, mtimeMs: 13 });
  assert.deepEqual(writes, [['/docs/nota.md', 'nuevo']]);
});

test('IA consulta modelos con el transporte y las credenciales del almacén inyectado', async () => {
  let state = { provider: 'openai', baseUrl: 'https://proveedor.example/v1', keys: { openai: 'clave-de-prueba' } };
  const requests = [];
  const service = createAiService({
    settings: {
      getJSON: () => state,
      setJSON: (_key, value) => {
        state = value;
      },
    },
    legacy: { read: () => '', archive: () => assert.fail('no hay migración') },
    documents: { resolveSafe: () => null, statSafe: () => null, readText: () => assert.fail('sin documentos') },
    transport: {
      fetch: async (url, init) => {
        requests.push({ url, authorization: init.headers.Authorization });
        return { ok: true, json: async () => ({ data: [{ id: 'modelo' }] }) };
      },
    },
  });
  assert.equal((await service.listModels()).models[0].id, 'modelo');
  assert.deepEqual(requests, [{ url: 'https://proveedor.example/v1/models', authorization: 'Bearer clave-de-prueba' }]);
  assert.doesNotMatch(JSON.stringify(service.publicConfig()), /clave-de-prueba/);
  state = { ...state, keys: {} };
  await assert.rejects(service.listModels(), { status: 400 });
  assert.equal(requests.length, 1);
});
