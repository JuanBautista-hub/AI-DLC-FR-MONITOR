import assert from 'node:assert/strict';
import { Before, Given, Then, When } from '@cucumber/cucumber';

import { ArtifactAnalyzerService } from '../../src/app/workspace/services/artifact-analyzer.service';

interface FilterState {
  analyzer: ArtifactAnalyzerService;
  markdown: string;
  analysis?: ReturnType<ArtifactAnalyzerService['analyze']>;
  previousIds?: string[];
  selectedLines?: number[];
}

let state: FilterState;

Before(() => {
  state = { analyzer: new ArtifactAnalyzerService(), markdown: '' };
});

Given('un documento Markdown con invariantes:', (markdown: string) => {
  state.markdown = markdown;
});

Given('un documento Markdown con tareas:', (markdown: string) => {
  state.markdown = markdown;
});

Given('un documento Markdown con una tarea y una marca inválida en la misma línea:', (markdown: string) => {
  state.markdown = markdown;
});

Given('un documento Markdown con una tarea y una marca inválida en líneas distintas:', (markdown: string) => {
  state.markdown = markdown;
});

When('analizo el documento con revisión {string}', (revision: string) => {
  state.analysis = state.analyzer.analyze(state.markdown, revision);
});

When('vuelvo a analizar el mismo contenido con revisión {string}', (revision: string) => {
  state.previousIds = state.analysis?.invariants.map((mark) => mark.id);
  state.analysis = state.analyzer.analyze(state.markdown, revision);
});

When('activo los filtros de tareas e invariantes', () => {
  state.selectedLines = state.analyzer.filterLines(state.analysis!, {
    pendingTasks: true,
    invariants: true,
  });
});

Then('el total de invariantes es {int}', (count: number) => {
  assert.equal(state.analysis?.invariantCount, count);
});

Then('la marca de la línea {int} es válida', (line: number) => {
  assert.equal(state.analysis?.invariants.find((mark) => mark.line === line)?.valid, true);
});

Then('la marca de la línea {int} es inválida por {string}', (line: number, reason: string) => {
  const mark = state.analysis?.invariants.find((candidate) => candidate.line === line);
  assert.equal(mark?.valid, false);
  assert.match(mark?.reason ?? '', new RegExp(reason, 'i'));
});

Then('las líneas de tareas pendientes son {int}', (line: number) => {
  assert.deepEqual(
    state.analysis?.tasks.filter((task) => !task.checked).map((task) => task.line),
    [line],
  );
});

Then('las líneas de apertura de invariantes inválidas son {int}, {int}', (first: number, second: number) => {
  assert.deepEqual(
    state.analysis?.invariants.filter((mark) => !mark.valid).map((mark) => mark.line),
    [first, second],
  );
});

Then('las marcas inválidas tienen un motivo', () => {
  const invalid = state.analysis?.invariants.filter((mark) => !mark.valid) ?? [];
  assert.ok(invalid.length > 0);
  assert.ok(invalid.every((mark) => Boolean(mark.reason)));
});

Then('las líneas resaltadas son {int}', (line: number) => {
  assert.deepEqual(state.selectedLines, [line]);
});

Then('las líneas resaltadas están vacías', () => {
  assert.deepEqual(state.selectedLines, []);
});

Then('los identificadores de invariantes cambian con la revisión', () => {
  assert.notDeepEqual(
    state.previousIds,
    state.analysis?.invariants.map((mark) => mark.id),
  );
});
