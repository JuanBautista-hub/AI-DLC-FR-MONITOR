'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAiService } = require('../../dist/server/services/ai');

function sseResponse(chunks) {
  const queue = [...chunks];
  return {
    ok: true,
    status: 200,
    body: {
      getReader() {
        return {
          async read() {
            if (!queue.length) return { done: true, value: undefined };
            return { done: false, value: new TextEncoder().encode(queue.shift()) };
          },
        };
      },
      cancel: async () => {},
    },
    text: async () => '',
    json: async () => ({}),
  };
}

function service(transport, initial) {
  let state = initial;
  return createAiService({
    settings: {
      getJSON: () => state,
      setJSON: (_key, value) => {
        state = value;
      },
    },
    legacy: { read: () => '', archive: () => assert.fail('no migra') },
    documents: { resolveSafe: () => null, statSafe: () => null, readText: () => '' },
    transport,
  });
}

const BASE = {
  provider: 'openai',
  baseUrl: 'https://proveedor.example/v1',
  model: 'modelo',
  keys: { openai: 'clave' },
};

test('analyzeStream emite start, delta y done desde SSE de OpenAI', async () => {
  const events = [];
  const svc = service(
    {
      fetch: async () =>
        sseResponse([
          'data: {"choices":[{"delta":{"content":"Hola"}}]}\n\n',
          'data: {"choices":[{"delta":{"content":" mundo"}}]}\n\n',
          'data: [DONE]\n\n',
        ]),
    },
    BASE,
  );
  await svc.analyzeStream(
    { prompt: 'saluda' },
    { signal: new AbortController().signal, onEvent: (e) => events.push(e) },
  );
  assert.equal(events[0].type, 'start');
  assert.deepEqual(
    events.filter((e) => e.type === 'delta').map((e) => e.text),
    ['Hola', ' mundo'],
  );
  assert.equal(events.at(-1).type, 'done');
});

test('analyzeStream convierte un fallo del proveedor en error público sin done', async () => {
  const events = [];
  const svc = service(
    {
      fetch: async () => ({
        ok: false,
        status: 401,
        text: async () => 'detalle privado con clave',
        body: { cancel: async () => {} },
      }),
    },
    BASE,
  );
  await svc.analyzeStream(
    { prompt: 'saluda' },
    { signal: new AbortController().signal, onEvent: (e) => events.push(e) },
  );
  assert.equal(events.at(-1).type, 'error');
  assert.ok(!events.some((e) => e.type === 'done'));
  assert.doesNotMatch(String(events.at(-1).error), /clave|detalle privado/);
});

test('listModels usa el transporte para openai, gemini y anthropic', async () => {
  const openai = service({ fetch: async () => ({ ok: true, json: async () => ({ data: [{ id: 'm1' }] }) }) }, BASE);
  assert.equal((await openai.listModels()).models[0].id, 'm1');

  const gemini = service(
    { fetch: async () => ({ ok: true, json: async () => ({ models: [{ name: 'models/g1', displayName: 'G' }] }) }) },
    { provider: 'gemini', baseUrl: 'https://g.example', keys: { gemini: 'k' } },
  );
  assert.equal((await gemini.listModels()).models[0].id, 'g1');

  const anthropic = service(
    { fetch: async () => ({ ok: true, json: async () => ({ data: [{ id: 'a1', display_name: 'A' }] }) }) },
    { provider: 'anthropic', baseUrl: 'https://a.example', keys: { anthropic: 'k' } },
  );
  assert.equal((await anthropic.listModels()).models[0].id, 'a1');
});

test('publicConfig no expone la credencial y saveConfig la conserva', () => {
  const svc = service({ fetch: async () => ({}) }, BASE);
  assert.doesNotMatch(JSON.stringify(svc.publicConfig()), /clave/);
  const saved = svc.saveConfig({ provider: 'openai', model: 'otro', apiKey: 'nueva-clave' });
  assert.doesNotMatch(JSON.stringify(saved), /nueva-clave/);
});

test('analyzeStream rechaza una pregunta vacía', async () => {
  const svc = service({ fetch: async () => ({}) }, BASE);
  await assert.rejects(
    svc.analyzeStream({ prompt: '   ' }, { signal: new AbortController().signal, onEvent: () => {} }),
    { status: 400 },
  );
});

test('analyzeStream emite delta desde SSE de Gemini', async () => {
  const events = [];
  const svc = service(
    {
      fetch: async () =>
        sseResponse([
          'data: {"candidates":[{"content":{"parts":[{"text":"Hola "},{"text":"Gemini"}]}}]}\n\n',
          'data: {"usageMetadata":{"totalTokenCount":3}}\n\n',
        ]),
    },
    { provider: 'gemini', baseUrl: 'https://g.example', model: 'gemini-x', keys: { gemini: 'k' } },
  );
  await svc.analyzeStream({ prompt: 'hola' }, { signal: new AbortController().signal, onEvent: (e) => events.push(e) });
  assert.deepEqual(
    events.filter((e) => e.type === 'delta').map((e) => e.text),
    ['Hola Gemini'],
  );
  assert.equal(events.at(-1).type, 'done');
});

test('analyzeStream emite delta desde SSE de Anthropic', async () => {
  const events = [];
  const svc = service(
    {
      fetch: async () =>
        sseResponse([
          'data: {"type":"content_block_delta","delta":{"text":"Hola Anthropic"}}\n\n',
          'data: {"type":"message_delta","usage":{"output_tokens":2}}\n\n',
        ]),
    },
    { provider: 'anthropic', baseUrl: 'https://a.example', model: 'claude', keys: { anthropic: 'k' } },
  );
  await svc.analyzeStream({ prompt: 'hola' }, { signal: new AbortController().signal, onEvent: (e) => events.push(e) });
  assert.deepEqual(
    events.filter((e) => e.type === 'delta').map((e) => e.text),
    ['Hola Anthropic'],
  );
  assert.equal(events.at(-1).type, 'done');
});

test('Gemini migra a un modelo sugerido cuando el actual ya no existe', async () => {
  const events = [];
  let call = 0;
  const svc = service(
    {
      fetch: async () => {
        call += 1;
        if (call === 1)
          return {
            ok: false,
            status: 404,
            text: async () => 'Please use models/gemini-1.5 for this request',
            body: { cancel: async () => {} },
          };
        return sseResponse(['data: {"candidates":[{"content":{"parts":[{"text":"ok"}]}}]}\n\n']);
      },
    },
    { provider: 'gemini', baseUrl: 'https://g.example', model: 'viejo', keys: { gemini: 'k' } },
  );
  await svc.analyzeStream({ prompt: 'hola' }, { signal: new AbortController().signal, onEvent: (e) => events.push(e) });
  assert.ok(events.some((e) => e.type === 'notice' && e.model === 'gemini-1.5'));
  assert.equal(events.at(-1).type, 'done');
});

test('createThinkFilter oculta bloques <think> aunque lleguen partidos', () => {
  const { createThinkFilter } = require('../../dist/server/services/ai-providers');
  const events = [];
  const filter = createThinkFilter((event) => events.push(event));
  filter.push('Hola <thi');
  filter.push('nk>razonamiento interno</th');
  filter.push('ink> mundo');
  filter.flush();
  assert.equal(events.map((event) => event.text).join(''), 'Hola  mundo');
});

test('analyzeStream no expone el razonamiento <think> del modelo en los deltas', async () => {
  const events = [];
  const svc = service(
    {
      fetch: async () =>
        sseResponse([
          'data: {"choices":[{"delta":{"content":"<think>pienso algo</think>Respuesta"}}]}\n\n',
          'data: [DONE]\n\n',
        ]),
    },
    BASE,
  );
  await svc.analyzeStream({ prompt: 'hola' }, { signal: new AbortController().signal, onEvent: (e) => events.push(e) });
  const text = events
    .filter((e) => e.type === 'delta')
    .map((e) => e.text)
    .join('');
  assert.equal(text, 'Respuesta');
  assert.equal(events.at(-1).type, 'done');
});

test('añade reglas de grounding y metadatos del proyecto al prompt', async () => {
  const calls = [];
  const svc = service(
    {
      fetch: async (_url, init) => {
        calls.push(JSON.parse(init.body));
        return sseResponse(['data: [DONE]\n\n']);
      },
    },
    BASE,
  );
  await svc.analyzeStream(
    { prompt: '¿De qué trata el proyecto?' },
    { signal: new AbortController().signal, onEvent: () => {} },
  );
  assert.match(calls[0].messages[0].content, /nunca inventes nombres de archivos/);
  assert.match(calls[0].messages[0].content, /<think>/);
});
