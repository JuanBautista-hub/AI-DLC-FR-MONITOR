import { After, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createAiService } from '../../server/services/ai';
import { createProjectContext } from '../../server/services/ai-project-context';

const source = 'spaces/default/intents/actual/pagos.md';
const knowledge = 'spaces/default/codekb/demo/pagos.md';

function write(root: string, name: string, text: string) {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function setup(world) {
  world.directory = fs.mkdtempSync(path.join(process.cwd(), '.ai-context-test-'));
  const project = { root: path.join(world.directory, 'uno', 'aidlc'), projectRoot: path.join(world.directory, 'uno') };
  world.project = project;
  write(project.root, 'spaces/default/intents/active-intent', 'actual');
  write(project.root, source, 'pagos AZUL');
  write(project.root, knowledge, 'pagos VERDE');
  write(project.root, 'spaces/default/intents/otro/pagos.md', 'pagos AJENOS');
  const settings = new Map();
  world.service = createAiService({
    project,
    settings: {
      getJSON: (key, fallback) => settings.get(key) ?? fallback,
      setJSON: (key, value) => {
        settings.set(key, value);
      },
    },
    legacy: { read: () => '', archive: () => {} },
    documents: {
      resolveSafe: (rel) => path.join(project.root, rel),
      statSafe: (file) => fs.statSync(file),
      readText: (file) => fs.readFileSync(file, 'utf8'),
    },
    transport: {
      fetch: async (_input, init) => {
        world.payload = JSON.parse(String(init?.body));
        return new Response('data: {"choices":[{"delta":{"content":"Respuesta"}}]}\n\n');
      },
    },
  });
}

function enable(world) {
  const projectId = world.service.publicConfig().projectContext.id;
  world.service.setProjectContext({ projectId, enabled: true });
  return projectId;
}

async function ask(world, options = {}) {
  world.events = [];
  await world.service.analyzeStream(
    {
      provider: 'ollama',
      model: 'fixture',
      prompt: 'pagos',
      useProjectContext: true,
      projectId: world.service.publicConfig().projectContext.id,
      ...options,
    },
    { signal: new AbortController().signal, onEvent: (event) => world.events.push(event) },
  );
}

After({ tags: '@ai-project-context' }, function () {
  if (this.directory) fs.rmSync(this.directory, { recursive: true, force: true });
});

Given('un proyecto con el contexto automático desactivado', function () {
  setup(this);
});
When('envío una consulta sin activarlo', async function () {
  await ask(this);
});
Then('no se envían fuentes automáticas', function () {
  assert.deepEqual(this.events[0].sources, []);
  assert.doesNotMatch(JSON.stringify(this.payload), /AZUL|VERDE/);
});
When('acepto el aviso sobre el envío de fragmentos y activo el contexto', function () {
  enable(this);
});
Then('las consultas pueden utilizar fuentes del proyecto abierto', async function () {
  await ask(this);
  assert.equal(this.events[0].sources.length, 2);
  assert.match(JSON.stringify(this.payload), /AZUL/);
});

Given('un proyecto con contexto activado y una conversación previa', async function () {
  setup(this);
  this.previousId = enable(this);
  await ask(this);
});
When('cambio a otro proyecto y envío una consulta', async function () {
  this.project.projectRoot = path.join(this.directory, 'dos');
  this.project.root = path.join(this.project.projectRoot, 'aidlc');
  this.payload = undefined;
  await assert.rejects(
    ask(this, { projectId: this.previousId, history: [{ role: 'user', content: 'HISTORIAL-UNO' }] }),
    { status: 409 },
  );
  assert.equal(this.payload, undefined);
  await ask(this);
});
Then('no se envían la conversación ni el contexto del proyecto anterior', function () {
  assert.doesNotMatch(JSON.stringify(this.payload), /HISTORIAL-UNO|AZUL|VERDE/);
});
Then('la activación del proyecto anterior no se aplica al nuevo', function () {
  assert.equal(this.service.publicConfig().projectContext.enabled, false);
  assert.deepEqual(this.events[0].sources, []);
});

Given('un intent activo y un intent distinto con documentos coincidentes', function () {
  setup(this);
});
When('consulto con contexto automático activado y un adjunto coincidente', async function () {
  enable(this);
  await ask(this, { paths: [source, source] });
});
Then('solo se envían fuentes elegibles y sin duplicados', function () {
  assert.doesNotMatch(JSON.stringify(this.payload), /AJENOS/);
  assert.equal(JSON.stringify(this.payload).match(/AZUL/g)?.length, 1);
});
Then('la respuesta muestra sus rutas y su origen real', function () {
  assert.deepEqual(this.events[0].sources, [
    { path: source, origin: 'manual' },
    { path: knowledge, origin: 'automatic' },
  ]);
});

Given('un bloque seleccionado y contexto automático activado', function () {
  setup(this);
  enable(this);
});
When('solicito una respuesta exclusiva sobre el bloque', async function () {
  await ask(this, { prompt: 'Resume este bloque: pagos BLOQUE-LOCAL', paths: [], useProjectContext: false });
});
Then('no se envían adjuntos ni fuentes automáticas', function () {
  assert.deepEqual(this.events[0].sources, []);
  assert.match(JSON.stringify(this.payload), /BLOQUE-LOCAL/);
  assert.doesNotMatch(JSON.stringify(this.payload), /AZUL|VERDE/);
});

Given('un conjunto de documentos que supera los límites de búsqueda', function () {
  setup(this);
  for (let index = 0; index <= 200; index++)
    write(this.project.root, `spaces/default/intents/actual/${index}.md`, 'pagos '.repeat(500));
  write(this.project.root, 'spaces/default/intents/actual/.oculto.md', 'pagos PRIVADO');
  write(this.project.root, 'spaces/default/intents/actual/credenciales.md', 'pagos PRIVADO');
  const outside = path.join(this.directory, 'fuera');
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside, 'contenido.md'), 'pagos PRIVADO');
  fs.symlinkSync(outside, path.join(this.project.root, 'spaces/default/intents/actual/00-enlace'), 'junction');
});
When('se buscan fragmentos relevantes', function () {
  this.result = createProjectContext(this.project).search('pagos');
});
Then('se examinan como máximo 200 candidatos y se envían como máximo 5 fragmentos de 2000 caracteres', function () {
  assert.equal(this.result.examined, 200);
  assert.equal(this.result.files.length, 5);
  assert.ok(this.result.files.every((file) => file.content.length <= 2000));
});
Then('no se leen rutas ocultas, credenciales ni enlaces simbólicos', function () {
  const result = createProjectContext(this.project).search('PRIVADO');
  assert.deepEqual(result.files, []);
});

Given('un documento elegible que desaparece durante la búsqueda', function () {
  setup(this);
  enable(this);
  fs.unlinkSync(path.join(this.project.root, source));
});
When('envío una consulta contextual', async function () {
  await ask(this);
});
Then('se omite el documento y la respuesta continúa progresivamente', function () {
  assert.deepEqual(this.events[0].sources, [{ path: knowledge, origin: 'automatic' }]);
  assert.deepEqual(
    this.events.map((event) => event.type),
    ['start', 'delta', 'done'],
  );
});
Then('los diagnósticos no contienen preguntas, fragmentos ni credenciales', function () {
  assert.doesNotMatch(JSON.stringify(this.events.filter((event) => event.type !== 'start')), /pagos|VERDE|AZUL/);
});
