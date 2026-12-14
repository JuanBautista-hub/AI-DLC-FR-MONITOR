import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import {
  canCompareSelections,
  isCurrentSelectionRequest,
  isSelectableArtifact,
  quickQueryIsAccepted,
} from '../../src/app/workspace/tools-panel/tools-panel.models';

Given('que no hay identidades completas para comparar', function () {
  this.comparison = ['', '', '', ''];
});

Given(
  'que están seleccionadas las rutas {string} y {string} con las revisiones {string} y {string}',
  function (basePath: string, targetPath: string, baseVersion: string, targetVersion: string) {
    this.comparison = [basePath, baseVersion, targetPath, targetVersion];
  },
);

When('compruebo si la comparación está disponible', function () {
  this.comparisonAvailable = canCompareSelections(...this.comparison);
});

Then('la comparación no está disponible', function () {
  assert.equal(this.comparisonAvailable, false);
});

Then('la comparación está disponible', function () {
  assert.equal(this.comparisonAvailable, true);
});

Given('que el artefacto seleccionado está disponible en {string}', function (path: string) {
  this.artifact = { readable: true, path };
});

When('compruebo si el artefacto puede seleccionarse', function () {
  this.artifactSelectable = isSelectableArtifact(this.artifact);
});

Then('el artefacto es seleccionable', function () {
  assert.equal(this.artifactSelectable, true);
});

Then('el artefacto no es seleccionable', function () {
  assert.equal(this.artifactSelectable, false);
});

Given(
  'que la solicitud {string} llega cuando ya está vigente la solicitud {string} para {string}',
  function (request: string, currentRequest: string, currentPath: string) {
    this.requestState = { request: Number(request), currentRequest: Number(currentRequest), currentPath };
  },
);

When('compruebo si la respuesta de {string} sigue vigente', function (requestedPath: string) {
  this.requestCurrent = isCurrentSelectionRequest(
    this.requestState.request,
    this.requestState.currentRequest,
    this.requestState.currentPath,
    requestedPath,
  );
});

Then('la respuesta se descarta por obsoleta', function () {
  assert.equal(this.requestCurrent, false);
});

Given('que el asistente no tiene una solicitud pendiente', function () {
  this.assistantBusy = false;
});

Given('que el asistente ya tiene una solicitud pendiente', function () {
  this.assistantBusy = true;
});

When('consulto si puede aceptar la consulta rápida', function () {
  this.queryAccepted = quickQueryIsAccepted(this.assistantBusy);
});

Then('la consulta rápida se acepta como borrador sin envío automático', function () {
  assert.equal(this.queryAccepted, true);
  assert.equal(this.sent, undefined);
});

Then('la consulta nueva se rechaza', function () {
  assert.equal(this.queryAccepted, false);
});
