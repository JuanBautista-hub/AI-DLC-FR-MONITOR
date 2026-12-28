'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const live = require('../../dist/server/services/live');

test('normaliza una escritura en streaming y la cierra al completarse', () => {
  live.reset();
  live.ingest({ type: 'user', sessionId: 's1', agent: 'opencode', text: 'crea el archivo' });
  live.ingest({ type: 'session', sessionId: 's1', status: 'busy' });

  const partial = JSON.stringify({ filePath: 'src/app/x.ts', content: 'linea 1\nlinea' });
  live.ingest({
    type: 'tool.part',
    sessionId: 's1',
    callId: 'call-1',
    tool: 'write',
    state: { status: 'pending', input: {}, raw: partial },
  });

  let state = live.snapshot();
  assert.equal(state.session.active, true);
  assert.equal(state.steps.length, 2);
  const write = state.steps.find((step) => step.id === 'call-1');
  assert.equal(write.status, 'running');
  assert.equal(write.operation, 'write');
  assert.equal(write.path, 'src/app/x.ts');
  assert.equal(write.content, 'linea 1\nlinea');
  assert.equal(write.label, 'Escribir archivo');
  assert.equal(state.files[0].path, 'src/app/x.ts');
  assert.equal(state.files[0].status, 'running');

  live.ingest({
    type: 'tool.before',
    sessionId: 's1',
    callId: 'call-1',
    tool: 'write',
    args: { filePath: 'src/app/x.ts', content: 'linea 1\nlinea 2\nlinea 3' },
  });
  live.ingest({
    type: 'tool.after',
    sessionId: 's1',
    callId: 'call-1',
    tool: 'write',
    args: { filePath: 'src/app/x.ts', content: 'linea 1\nlinea 2\nlinea 3' },
    output: 'Archivo escrito',
  });

  state = live.snapshot();
  const done = state.steps.find((step) => step.id === 'call-1');
  assert.equal(done.status, 'done');
  assert.equal(done.content, 'linea 1\nlinea 2\nlinea 3');
  assert.equal(typeof done.durationMs, 'number');
  assert.equal(state.files[0].status, 'done');
  assert.equal(state.files[0].lines, 3);
});

test('resuelve ediciones, parches y cierra pasos colgados al quedar la sesión inactiva', () => {
  live.reset();
  live.ingest({
    type: 'tool.before',
    sessionId: 's2',
    callId: 'edit-1',
    tool: 'edit',
    args: { filePath: 'src/app/a.ts', oldString: 'const a = 1;', newString: 'const a = 2;' },
  });
  live.ingest({
    type: 'tool.before',
    sessionId: 's2',
    callId: 'patch-1',
    tool: 'apply_patch',
    args: { patchText: '*** Update File: src/app/b.ts\n@@\n-uno\n+dos\n' },
  });
  live.ingest({
    type: 'tool.before',
    sessionId: 's2',
    callId: 'bash-1',
    tool: 'bash',
    args: { command: 'npm test' },
  });

  let state = live.snapshot();
  const edit = state.steps.find((step) => step.id === 'edit-1');
  const patch = state.steps.find((step) => step.id === 'patch-1');
  const bash = state.steps.find((step) => step.id === 'bash-1');
  assert.equal(edit.operation, 'edit');
  assert.equal(edit.oldString, 'const a = 1;');
  assert.equal(edit.newString, 'const a = 2;');
  assert.equal(patch.operation, 'patch');
  assert.equal(patch.path, 'src/app/b.ts');
  assert.match(patch.patch, /Update File/);
  assert.equal(bash.operation, 'command');
  assert.equal(bash.command, 'npm test');

  live.ingest({ type: 'session', sessionId: 's2', status: 'idle' });
  state = live.snapshot();
  assert.equal(state.session.active, false);
  for (const id of ['edit-1', 'patch-1', 'bash-1']) {
    const step = state.steps.find((item) => item.id === id);
    assert.equal(step.status, 'done');
    assert.ok(step.finishedAt);
  }
});

test('acumula el texto de la IA, normaliza el plan y limpia el estado', () => {
  live.reset();
  live.ingest({ type: 'assistant', sessionId: 's3', messageId: 'm1', partId: 'p1', text: 'Hola' });
  live.ingest({ type: 'assistant', sessionId: 's3', messageId: 'm1', partId: 'p1', delta: ' mundo' });
  let state = live.snapshot();
  assert.equal(state.assistant.length, 1);
  assert.equal(state.assistant[0].text, 'Hola mundo');
  assert.equal(state.assistant[0].streaming, true);

  live.ingest({
    type: 'todo',
    sessionId: 's3',
    todos: [
      { content: 'Leer', status: 'completed' },
      { content: 'Editar', status: 'in_progress' },
      { content: 'Rara', status: 'otro' },
    ],
  });
  live.ingest({ type: 'session', sessionId: 's3', status: 'idle' });
  state = live.snapshot();
  assert.deepEqual(
    state.todos.map((todo) => todo.status),
    ['completed', 'in_progress', 'pending'],
  );
  assert.equal(state.assistant[0].streaming, false);

  live.clear();
  state = live.snapshot();
  assert.equal(state.steps.length, 0);
  assert.equal(state.assistant.length, 0);
  assert.equal(state.todos.length, 0);
  assert.equal(state.session.active, false);
  assert.equal(live.ingest(null), 0);
});

test('la demo inicia y se puede cancelar sin dejar temporizadores activos', () => {
  live.reset();
  assert.equal(live.startDemo(), true);
  live.clear();
  const state = live.snapshot();
  assert.equal(state.steps.length, 0);
  assert.equal(state.session.active, false);
});

test('acepta cambios de disco genéricos y evita duplicar escrituras del agente', () => {
  live.reset();
  live.ingest({ type: 'file.change', path: 'src/solo.txt', operation: 'write', content: 'hola' });
  let state = live.snapshot();
  const first = state.steps.find((step) => step.agent === 'fs');
  assert.equal(first.label, 'Archivo escrito en disco');
  assert.equal(first.operation, 'write');
  assert.equal(first.status, 'done');
  assert.equal(first.content, 'hola');
  assert.equal(state.session.active, false);
  assert.equal(state.files[0].path, 'src/solo.txt');

  live.ingest({
    type: 'file.change',
    path: 'src/solo.txt',
    operation: 'edit',
    oldString: 'hola',
    newString: 'hola mundo',
  });
  state = live.snapshot();
  assert.equal(state.steps.filter((step) => step.agent === 'fs').length, 2);
  const edited = state.steps[state.steps.length - 1];
  assert.equal(edited.label, 'Archivo editado en disco');
  assert.equal(edited.oldString, 'hola');

  // Un paso de escritura del agente reciente suprime el evento equivalente de disco.
  live.ingest({
    type: 'tool.before',
    sessionId: 's',
    callId: 'agent-write',
    tool: 'write',
    agent: 'claude-code',
    args: { filePath: 'src/agente.txt', content: 'a' },
  });
  live.ingest({
    type: 'tool.after',
    sessionId: 's',
    callId: 'agent-write',
    tool: 'write',
    agent: 'claude-code',
    args: {},
    output: 'ok',
  });
  const before = live.snapshot().steps.length;
  live.ingest({ type: 'file.change', path: 'src/agente.txt', operation: 'write', content: 'a' });
  assert.equal(live.snapshot().steps.length, before);

  // La raíz del agente permite relativizar rutas de otro proyecto.
  live.ingest({
    type: 'file.change',
    path: '/otro/proyecto/src/x.ts',
    operation: 'write',
    content: 'x',
    root: '/otro/proyecto',
  });
  const externalState = live.snapshot('/otro/proyecto');
  const external = externalState.steps[externalState.steps.length - 1];
  assert.equal(external.path, 'src/x.ts');
  assert.equal(
    live.snapshot().steps.some((step) => step.path === 'src/x.ts'),
    false,
    'el evento de otro proyecto no aparece en el proyecto activo',
  );
});

test('minimalChange recorta el cambio a un bloque con contexto', () => {
  const { minimalChange } = require('../../dist/server/services/live-fs');
  const change = minimalChange('uno\ndos\ntres\ncuatro\ncinco\nseis', 'uno\ndos\ntres\nCUATRO\ncinco\nseis');
  assert.match(change.oldString, /cuatro/);
  assert.match(change.newString, /CUATRO/);
  assert.match(change.oldString, /tres/);
  assert.match(change.newString, /cinco/);
  assert.doesNotMatch(change.oldString, /uno/);
});

test('aísla la actividad en vivo por proyecto', () => {
  live.reset();
  live.ingest({ type: 'user', sessionId: 's', agent: 'agente-a', text: 'proyecto A', root: '/proyectos/alfa' });
  live.ingest({ type: 'user', sessionId: 's', agent: 'agente-b', text: 'proyecto B', root: '/proyectos/beta' });
  const a = live.snapshot('/proyectos/alfa');
  const b = live.snapshot('/proyectos/beta');
  assert.equal(a.steps.length, 1);
  assert.equal(a.steps[0].text, 'proyecto A');
  assert.equal(a.session.agent, 'agente-a');
  assert.equal(b.steps.length, 1);
  assert.equal(b.steps[0].text, 'proyecto B');
  assert.equal(b.session.agent, 'agente-b');

  live.clear('/proyectos/alfa');
  assert.equal(live.snapshot('/proyectos/alfa').steps.length, 0);
  assert.equal(live.snapshot('/proyectos/beta').steps.length, 1);
  live.reset();
});

test('la demo usa rutas de ejemplo propias del proyecto activo', async () => {
  live.reset();
  assert.equal(live.startDemo(), true);
  await new Promise((resolve) => setTimeout(resolve, 1900));
  const state = live.snapshot();
  live.clear();
  assert.ok(state.steps.length > 0, 'la demo emite pasos');
  const paths = state.steps.map((step) => step.path).filter(Boolean);
  assert.ok(paths.length > 0, 'la demo incluye archivos de ejemplo');
  assert.ok(
    paths.every((item) => item.startsWith('demo/')),
    `las rutas de la demo deben ser neutrales (demo/...): ${paths.join(', ')}`,
  );
  assert.ok(
    state.steps.every((step) => !String(step.path || '').startsWith('src/app/live')),
    'sin rutas del visor',
  );
});
