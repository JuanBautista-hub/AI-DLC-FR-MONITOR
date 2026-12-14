import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Given, Then, When } from '@cucumber/cucumber';
import { AiActionsService, summaryCanRun, validateAiStreamEvent } from '../../src/app/ai/ai-actions.service';
import type { BlockAiIntent } from '../../src/app/workspace/models/block-actions.models';

interface AiWorld {
  browserOutput: string;
  actions: AiActionsService;
  intent: BlockAiIntent;
  started: boolean;
  invalidRejected: boolean;
  terminalTypes: string[];
}

Given('un bloque inmutable y documentos e historial previos no vacíos', function () {
  // Los datos tipados y las aserciones DOM/C4 están en los specs integrados,
  // ejecutados en Chrome por el siguiente paso, no en una simulación duplicada.
});
When('recorro Preguntar, Resumir, cancelación y reintento en Chrome', { timeout: 120000 }, function (this: AiWorld) {
  const result = spawnSync(
    process.execPath,
    [
      'node_modules/@angular/cli/bin/ng.js',
      'test',
      '--watch=false',
      '--karma-config=scripts/karma.ai-actions.conf.cjs',
      '--browsers=ChromeHeadless1024',
      '--include=src/app/ai/ai-view/ai-view.component.spec.ts',
      '--include=src/app/ai/ai-actions-route.spec.ts',
      '--include=src/app/app-shell/app-shell.component.spec.ts',
    ],
    { encoding: 'utf8', timeout: 110000, maxBuffer: 4 * 1024 * 1024 },
  );
  this.browserOutput = result.stdout + result.stderr;
  assert.equal(result.status, 0, this.browserOutput);
});
Then('C4 aísla el bloque, muestra fragmentos y conserva la instantánea al reintentar', function (this: AiWorld) {
  assert.match(this.browserOutput, /TOTAL:.*SUCCESS/);
});
Then('puedo saltar al encabezado durante el stream a 1024 píxeles', function (this: AiWorld) {
  assert.match(this.browserOutput, /U6 rendimiento: viewport=1024/);
});

Given('un asistente disponible para acciones rápidas', function (this: AiWorld) {
  this.actions = new AiActionsService();
});
When('precargo la consulta {string}', function (this: AiWorld, prompt: string) {
  assert.equal(this.actions.requestQuickQuery(prompt), true);
});
Then('la consulta queda pendiente sin transmitir', function (this: AiWorld) {
  assert.equal(this.actions.pendingIntent()?.quickPrompt, 'Explica los riesgos');
  assert.equal(this.actions.pendingIntent()?.status, 'idle');
  assert.equal(this.actions.active(), false);
});
When('comienza una petición del asistente e intento otra acción', function (this: AiWorld) {
  this.actions.active.set(true);
  assert.equal(this.actions.request({ kind: 'ask', path: 'x.md', blockText: 'nuevo' }), false);
});
Then('la segunda acción se rechaza con aviso visible', function (this: AiWorld) {
  assert.match(this.actions.notice(), /Espera|activa/);
});

Given('una intención de resumen pendiente', function (this: AiWorld) {
  this.intent = { kind: 'summarize', path: 'record.md', blockText: '# Contexto' };
});

When('la configuración ya cargó pero el token sigue pendiente', function () {});

Then('la acción de resumen no se puede enviar todavía', function (this: AiWorld) {
  assert.equal(summaryCanRun(this.intent, true, false, '', 'local', 'model'), false);
});

Given('que comenzó un stream válido', function (this: AiWorld) {
  this.started = validateAiStreamEvent({ type: 'start', provider: 'local', model: 'm', files: [] }, false).started;
});

When('recibo los eventos done, error y aborted', function (this: AiWorld) {
  this.terminalTypes = [];
  for (const event of [{ type: 'done' }, { type: 'error', error: 'fallo' }, { type: 'aborted' }]) {
    this.terminalTypes.push(validateAiStreamEvent(event, this.started).event.type);
  }
});

Then('cada evento terminal pertenece al protocolo C4', function (this: AiWorld) {
  assert.deepEqual(this.terminalTypes, ['done', 'error', 'aborted']);
});

Given('que todavía no comenzó un stream', function (this: AiWorld) {
  this.started = false;
});

When('recibo un delta antes de start o un tipo desconocido', function (this: AiWorld) {
  this.invalidRejected = true;
  for (const event of [{ type: 'delta', text: 'x' }, { type: 'other' }]) {
    assert.throws(() => validateAiStreamEvent(event, this.started));
  }
});

Then('el evento se rechaza como inválido', function (this: AiWorld) {
  assert.equal(this.invalidRejected, true);
});
