'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createAiService } = require('../../dist/server/services/ai');

test('el fallo del proveedor no registra contenido ni credenciales y conserva C4', async () => {
  const secret = 'CLAVE_FICTICIA_PRIVADA';
  const content = 'CONTENIDO_FICTICIO_PRIVADO';
  const service = createAiService({
    settings: {
      getJSON: () => ({ provider: 'openai', model: 'test', keys: { openai: secret } }),
      setJSON: () => {},
    },
    transport: {
      fetch: async () => {
        throw new Error(`${secret} ${content}`);
      },
    },
    documents: { resolveSafe: () => null, statSafe: () => null, readText: () => '' },
    legacy: { read: () => '', archive: () => {} },
  });
  const logs = [];
  const events = [];
  const original = console.error;
  console.error = (...args) => logs.push(args.join(' '));
  try {
    await service.analyzeStream(
      { prompt: content, paths: [], history: [] },
      { signal: new AbortController().signal, onEvent: (event) => events.push(event) },
    );
    assert.equal(events[0].type, 'start');
    assert.equal(events.at(-1).type, 'error');
    assert.ok(logs.length > 0);
    for (const marker of [secret, content]) {
      assert.equal(JSON.stringify(logs).includes(marker), false);
      assert.equal(JSON.stringify(events).includes(marker), false);
    }
  } finally {
    console.error = original;
  }
});
