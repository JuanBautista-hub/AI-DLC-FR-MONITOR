import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Given, Then, When } from '@cucumber/cucumber';
import { FileEditor, FileTabs } from '../../src/app/terminal/terminal-view/terminal-file.models';
import { renderMarkdown } from '../../src/app/document/models/document-view.models';
import { resolveMarkdownReference } from '../../src/app/document/models/markdown-file-reference';

interface BrowserScenario {
  spec: string;
  tests: number;
  karmaConfig?: string;
  browser?: string;
  marker?: string;
}

interface DraftWorld {
  editor: FileEditor;
  tabs: FileTabs;
  rendered: string;
  source: string;
  result: { status: number | null; output: string };
  expectedTests?: number;
  expectedMarker?: string;
}

const acceptance = 'src/app/terminal/terminal-view/acceptance';
const scenarios = new Map<string, BrowserScenario>([
  ['despliego y minimizo el detalle de actividad', { spec: `${acceptance}/activity-history.spec.ts`, tests: 1 }],
  ['consulto la franja de agentes', { spec: `${acceptance}/activity-empty-error.spec.ts`, tests: 1 }],
  [
    'activo con teclado copiar ruta o selecciono el modo de terminal',
    { spec: `${acceptance}/path-terminal-controls.spec.ts`, tests: 1 },
  ],
  ['consulto la distribución de la franja', { spec: `${acceptance}/compact-toolbar.spec.ts`, tests: 1 }],
  ['consulto la fila superior de espacio y franja', { spec: `${acceptance}/workspace-alignment.spec.ts`, tests: 1 }],
  ['consulto la posición de ruta y terminal', { spec: `${acceptance}/path-under-toolbar.spec.ts`, tests: 1 }],
  [
    'abro la confirmación de cambio de espacio y la cancelo',
    { spec: `${acceptance}/workspace-change-dialog.spec.ts`, tests: 1 },
  ],
  ['intento recargar o cambiar de proyecto', { spec: `${acceptance}/draft-reload-project-change.spec.ts`, tests: 1 }],
  ['utilizo las acciones del visor', { spec: `${acceptance}/viewer-actions-formats.spec.ts`, tests: 1 }],
  [
    'desplazo la página y después el contenido del archivo',
    {
      spec: `${acceptance}/page-document-scroll.spec.ts`,
      tests: 1,
      karmaConfig: 'scripts/karma.terminal-desktop.conf.cjs',
      browser: 'ChromeHeadlessDesktop',
      marker: 'FR9 escritorio:',
    },
  ],
]);

const suites = new Map<string, { status: number | null; output: string }>();

function runSpec(scenario: BrowserScenario): { status: number | null; output: string } {
  const browser = scenario.browser ?? 'ChromeHeadless';
  const key = `${browser}|${scenario.karmaConfig ?? 'default'}|${scenario.spec}`;
  const cached = suites.get(key);
  if (cached) return cached;
  const args = [
    'node_modules/@angular/cli/bin/ng.js',
    'test',
    '--watch=false',
    ...(scenario.karmaConfig ? [`--karma-config=${scenario.karmaConfig}`] : []),
    `--browsers=${browser}`,
    `--include=${scenario.spec}`,
  ];
  const processResult = spawnSync(process.execPath, args, {
    encoding: 'utf8',
    timeout: 110000,
    maxBuffer: 8 * 1024 * 1024,
  });
  const result = { status: processResult.status, output: processResult.stdout + processResult.stderr };
  suites.set(key, result);
  return result;
}

for (const phrase of [
  'que existe actividad histórica de agentes',
  'que la actividad está vacía o su consulta falla',
  'que hay una ruta de trabajo abreviada',
  'que hay un archivo compatible abierto',
  'que abro un archivo largo en una ventana de escritorio',
  'que existen cambios sin guardar en la vista',
]) {
  Given(phrase, function () {});
}

for (const [phrase, scenario] of scenarios) {
  When(phrase, { timeout: 120000 }, function (this: DraftWorld) {
    this.expectedTests = scenario.tests;
    this.expectedMarker = scenario.marker;
    this.result = runSpec(scenario);
  });
}

for (const phrase of [
  'se identifica como histórica y el espacio del detalle se recupera',
  'se informa el estado y los archivos siguen disponibles',
  'se copia la ruta completa o se solicita el modo elegido con errores visibles',
  'los controles accesibles comparten una fila compacta sin etiquetas innecesarias',
  'el enlace de espacio y la franja comparten la fila superior sin título redundante',
  'la ruta y su copia aparecen debajo y la terminal al extremo derecho',
  'se advierte antes de perder los cambios',
  'se conserva el borrador y confirmar permite llegar al selector',
  'permanecen disponibles edición, recarga, zoom, pantalla completa e IA',
  'puedo subir el panel y llegar al final del archivo',
]) {
  Then(phrase, function (this: DraftWorld) {
    assert.equal(this.result.status, 0, this.result.output);
    assert.ok(this.expectedTests && this.expectedTests > 0, 'El escenario no declaró su spec de aceptación.');
    assert.match(this.result.output, new RegExp(`TOTAL: ${this.expectedTests} SUCCESS`));
    assert.doesNotMatch(this.result.output, /FAILED|SKIPPED|PENDING/);
    if (this.expectedMarker) {
      assert.ok(
        this.result.output.includes(this.expectedMarker),
        `La ejecución no produjo la marca de verificación ${this.expectedMarker}: ${this.result.output}`,
      );
    }
  });
}

Given('que abro varios archivos y vuelvo a abrir uno de ellos', function (this: DraftWorld) {
  this.tabs = new FileTabs();
  this.tabs.open('uno.md');
  this.tabs.open('dos.md');
  this.tabs.open('uno.md');
});

Given('que abro un archivo Markdown con contenido no confiable', function (this: DraftWorld) {
  this.source = '# Guía\n\n<script>alert(1)</script>\n\n[Otro](otro.md)';
  this.editor = new FileEditor();
  this.editor.load({ path: 'docs/guia.md', content: this.source, version: '1' });
});

When('alterno lectura, fuente y edición', function (this: DraftWorld) {
  this.rendered = renderMarkdown(this.editor.text, true);
  assert.equal(this.editor.text, this.source);
  this.editor.editing = true;
  this.editor.text += '\n\nEdición';
});

Then('veo el contenido sin ejecutar código y puedo seguir referencias permitidas', function (this: DraftWorld) {
  assert.match(this.rendered, /<h1[^>]*>Guía<\/h1>/);
  assert.doesNotMatch(this.rendered, /<script>/);
  assert.match(this.rendered, /&lt;script&gt;/);
  assert.deepEqual(resolveMarkdownReference('docs/guia.md', 'otro.md'), { path: 'docs/otro.md', anchor: '' });
  assert.equal(resolveMarkdownReference('docs/guia.md', '../../fuera.md'), null);
  assert.ok(this.editor.dirty);
});

When('selecciono y cierro una pestaña', function (this: DraftWorld) {
  this.tabs.open('dos.md');
  this.tabs.close('dos.md');
});

Then('existe una pestaña por ruta y las demás se conservan', function (this: DraftWorld) {
  assert.deepEqual(this.tabs.paths, ['uno.md']);
  assert.equal(this.tabs.active, 'uno.md');
});

Given('que un archivo abierto tiene cambios sin guardar', function (this: DraftWorld) {
  this.editor = new FileEditor();
  this.editor.load({ path: 'notas.md', content: 'original', version: '1' });
  this.editor.text = 'borrador';
});

When('intento cambiarlo o cerrar su pestaña', function (this: DraftWorld) {
  this.editor.check('otro.md', '1');
});

Then('puedo guardar, descartar o cancelar sin perder el borrador ante errores', async function (this: DraftWorld) {
  assert.deepEqual(this.editor.choices, ['save', 'discard', 'cancel']);
  await this.editor.run(async () => {
    throw new Error('Error de guardado');
  });
  assert.equal(this.editor.error, 'Error de guardado');
  assert.equal(this.editor.current?.path, 'notas.md');
  assert.equal(this.editor.text, 'borrador');
  this.editor.cancel();
  assert.equal(this.editor.text, 'borrador');
});
