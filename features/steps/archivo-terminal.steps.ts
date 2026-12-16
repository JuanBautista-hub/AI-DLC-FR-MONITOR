import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import { join, resolve } from 'node:path';
import { Before, After, Given, Then, When } from '@cucumber/cucumber';
import { terminalFiles } from '../../server/services/terminal-files';
import { sessionEdits } from '../../server/services/session-edits';
import { fileList, FileEditor } from '../../src/app/terminal/terminal-view/terminal-file.models';

let dir: string, root: string, selected: string, target: string;
let editor: FileEditor, files: ReturnType<typeof terminalFiles>, edits: ReturnType<typeof sessionEdits>;
let list: ReturnType<typeof fileList>, actions: string[], failure: unknown;
const scope = { tags: '@archivo-terminal' };
When('rescato el borrador en otra ruta', () => {
  files.write('notas.md', editor.text, null, 'rescate.md');
});
Then('solo existe la copia con el texto local', () => {
  assert.equal(files.read('rescate.md').content, 'local');
  assert.equal(fs.existsSync(join(root, 'notas.md')), false);
});
When('reinicio el proceso de terminal', () => {
  edits.start(root);
  list = fileList('', edits.list(root));
});
Before(scope, () => {
  dir = fs.mkdtempSync(resolve('bdd-terminal-'));
  root = join(dir, 'project');
  fs.mkdirSync(root);
  fs.writeFileSync(join(root, 'notas.md'), 'base');
  editor = new FileEditor();
  edits = sessionEdits();
  edits.start(root);
  selected = '';
  files = terminalFiles(root, 1024);
  failure = null;
});
After(scope, () => {
  fs.rmSync(dir, { recursive: true, force: true });
});
Given('que no hay archivo seleccionado ni archivos atribuidos al agente', () => {
  selected = '';
  edits.reset();
});
Given(/^que el visor selecciona «([^»]+)»$/, (path: string) => {
  selected = files.read(path).path;
});
Given(/^una herramienta de edición del agente completa la modificación de «([^»]+)»$/, (path: string) => {
  edits.record(path);
});
Given(/^que el watcher detecta un cambio en «([^»]+)»$/, (path: string) => {
  fs.writeFileSync(join(root, path), 'externo');
});
When('consulto los archivos de la terminal', () => {
  list = fileList(selected, edits.list(root));
});
Then('se muestra «No hay ningún archivo seleccionado»', () => assert.equal(list.initial, ''));
Then(/^«([^»]+)» aparece como selección del visor$/, (path: string) => assert.equal(list.selected, path));
Then(/^«([^»]+)» aparece como archivo del agente$/, (path: string) => assert.equal(list.files[0]?.path, path));
Then(/^«([^»]+)» no aparece como archivo del agente$/, (path: string) =>
  assert.ok(!list.files.some((f) => f.path === path)),
);
Given(/^que está abierto el archivo permitido «([^»]+)»$/, (path: string) => editor.load(files.read(path)));
When('consulto sus acciones', () => {
  actions = editor.actions;
});
Then('puedo ver, editar, guardar, recargar, descartar y copiar la ruta', () => {
  for (const id of ['view', 'edit', 'save', 'reload', 'discard', 'copy']) assert.ok(actions.includes(id));
});
Then('puedo analizar el archivo y preguntar sobre él con IA', () =>
  assert.ok(actions.includes('summarize') && actions.includes('ask')),
);
Given(/^que «([^»]+)» tiene cambios locales (sin cambio externo|y cambios externos)$/, (path: string, mode: string) => {
  editor.load(files.read(path));
  editor.text = 'local';
  if (mode.startsWith('y')) fs.writeFileSync(join(root, path), 'externo');
});
When('intento abrir otro archivo y cancelo', () => {
  editor.check('otro.md', files.read(editor.current!.path).version);
  assert.ok(editor.choices.includes('cancel'));
  editor.cancel();
});
Then(/^«([^»]+)» y su edición local permanecen intactos$/, (path: string) => {
  assert.equal(editor.current?.path, path);
  assert.equal(editor.text, 'local');
  assert.ok(editor.dirty);
});
When('intento guardar o cambiar de archivo', () => {
  const file = editor.current!;
  assert.throws(() => files.write(file.path, editor.text, file.version), { status: 409 });
  editor.check('otro.md', files.read(file.path).version);
});
Then('solo se ofrecen recargar descartando, guardar como copia o cancelar', () =>
  assert.deepEqual(editor.choices, ['reload', 'save-copy', 'cancel']),
);
Then(/^(?:el contenido externo|el archivo original) no se sobrescribe$/, () =>
  assert.equal(files.read('notas.md').content, 'externo'),
);
Given('el guardado falla', () => {
  fs.unlinkSync(join(root, 'notas.md'));
});
When('intento guardar antes de cambiar de archivo', () =>
  editor.run(async () => {
    const file = editor.current!;
    editor.load(files.write(file.path, editor.text, file.version));
  }),
);
Then('se muestra una alerta con el error', () => assert.match(editor.error, /encontró/));
When('guardo una copia en un destino permitido existente', () => {
  fs.writeFileSync(join(root, 'copia.md'), 'anterior');
  try {
    files.write(editor.current!.path, editor.text, null, 'copia.md');
  } catch (e) {
    failure = e;
  }
});
Then('se solicita confirmación antes de sobrescribir el destino', () => {
  assert.equal((failure as { status: number }).status, 409);
  assert.equal(files.read('copia.md').content, 'anterior');
});
Given(/^que intento abrir o copiar en «([^»]+)»$/, (path: string) => {
  target = path;
  if (path.startsWith('enlace-fuera/')) fs.symlinkSync(dir, join(root, 'enlace-fuera'), 'junction');
  if (path.endsWith('.dat')) fs.writeFileSync(join(root, path), Buffer.from([0, 255]));
});
When('se comprueba el acceso al archivo', () => {
  assert.throws(() => files.read(target), { status: 403 });
  try {
    files.write('notas.md', 'texto', null, target);
  } catch (e) {
    failure = e;
  }
});
Then('se deniega el acceso y se muestra un mensaje claro', () =>
  assert.match((failure as Error).message, /Acceso denegado/),
);
