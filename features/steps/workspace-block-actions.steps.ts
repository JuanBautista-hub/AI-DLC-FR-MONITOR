import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';

import { ArtifactAnalyzerService } from '../../src/app/workspace/services/artifact-analyzer.service';
import {
  availableBlockActions,
  createBlockIntent,
  resolveBlock,
  verifyBlock,
  type BlockContext,
  type BlockSelection,
  type BlockSource,
} from '../../src/app/workspace/models/block-actions.models';
import { editorOffset, insertTemplate, type TemplateName } from '../../src/app/workspace/models/editor-context.models';

const body = '## Igual\r\nDos\r\n<!-- INVARIANT: bien -->\r\n<!-- INVARIANT mal -->';

interface U5World {
  source: BlockSource;
  selection: BlockSelection;
  context: BlockContext;
  inserted: string;
}

Given('el Markdown U5 con títulos repetidos', function (this: U5World) {
  const markdown = `# Inicio\r\n## Igual\r\nUno\r\n\r\n${body}\r\n# Fin\r\n<!-- INVARIANT: fuera -->`;
  this.source = { path: 'aidlc/prueba.md', markdown, analysis: new ArtifactAnalyzerService().analyze(markdown, '1') };
});

When('selecciono la línea {int} del Markdown U5', function (this: U5World, line: number) {
  this.selection = { path: this.source.path, contentRevision: '1', startLine: line, endLine: line };
  const context = resolveBlock(this.source, this.selection);
  assert.ok(context);
  this.context = context;
});

Then('el bloque U5 abarca las líneas {int} a {int}', function (this: U5World, start: number, end: number) {
  assert.equal(this.context.startLine, start);
  assert.equal(this.context.endLine, end);
  assert.equal(this.context.blockText, body);
});

Then('el bloque protegido U5 no permite editar', function () {
  assert.deepEqual(availableBlockActions(false), ['ask', 'summarize', 'verify']);
});

Then('U5 informa una marca válida y una inválida con su motivo, sin entregar texto', function (this: U5World) {
  const result = verifyBlock(this.source, this.context);
  assert.ok(result);
  assert.deepEqual(
    result.map(({ line, valid }) => [line, valid]),
    [
      [7, true],
      [8, false],
    ],
  );
  assert.match(result[1].reason ?? '', /Falta/);
  assert.ok(result.every((mark) => !('blockText' in mark)));
});

Then('U5 entrega únicamente la segunda subsección al pedir un resumen', function (this: U5World) {
  assert.deepEqual(createBlockIntent(this.source, this.context, 'summarize'), {
    kind: 'summarize',
    path: this.source.path,
    blockText: body,
  });
});

Then('U5 rechaza la selección de la revisión anterior', function (this: U5World) {
  const source = { ...this.source, analysis: { ...this.source.analysis, contentRevision: '2' } };
  assert.equal(resolveBlock(source, this.selection), null);
  assert.equal(createBlockIntent(source, this.context, 'ask'), null);
});

Then('U5 solo calcula un salto para un borrador idéntico', function (this: U5World) {
  const { markdown } = this.source;
  assert.equal(editorOffset(markdown, markdown, this.context.startLine), '# Inicio\n## Igual\nUno\n\n'.length);
  assert.equal(editorOffset(markdown, markdown.replace('Dos', 'Distinto'), this.context.startLine), null);
});

When('inserto la plantilla U5 {string}', function (this: U5World, name: TemplateName) {
  this.inserted = insertTemplate('Antes\r\nDespués', 6, name).content;
});

Then('solo se inserta el encabezado U5 {string} entre ambos extremos', function (this: U5World, name: string) {
  assert.match(this.inserted, /^Antes\r\n[\s\S]*Después$/);
  assert.ok(this.inserted.includes(`## ${name}\r\n`));
  assert.equal(this.inserted.replace(/\r\n/g, '').includes('\n'), false);
});
