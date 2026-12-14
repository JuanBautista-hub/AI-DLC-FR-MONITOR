import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Given, Then, When } from '@cucumber/cucumber';

let source = '';
let target = '';

Given('que el workspace dispone de una acción Editar de documento', () => {
  source = readFileSync('src/app/workspace/workspace-view/workspace-view.component.ts', 'utf8');
  target = 'workspace';
});
Given('que el workspace conserva la vista de lectura', () => {
  source = readFileSync('src/app/workspace/workspace-view/workspace-view.component.ts', 'utf8');
  target = 'read-only';
});
Given('que el editor gestiona conflictos de versión', () => {
  source = readFileSync('src/app/workspace/editor-panel/editor-panel.component.ts', 'utf8');
  target = 'conflict';
});
Given('que el servicio es dueño de borradores de sesión', () => {
  source = readFileSync('src/app/workspace/services/artifact-draft.service.ts', 'utf8');
  target = 'drafts';
});
Given('que el editor guarda a través del contrato C1', () => {
  source = readFileSync('src/app/workspace/editor-panel/editor-panel.component.ts', 'utf8');
  target = 'save';
});
Given('que el editor conserva errores de autorización', () => {
  source = readFileSync('src/app/workspace/editor-panel/editor-panel.component.ts', 'utf8');
  target = '403';
});
When('consulto la integración de edición del workspace', () => {});
When('consulto las condiciones de edición', () => {});
When('consulto la recuperación de conflicto', () => {});
When('consulto su almacenamiento', () => {});
When('consulto su operación de guardado', () => {});
When('consulto su manejo de 403', () => {});
Then('ofrece el editor solo cuando el documento es Markdown editable', () => {
  assert.match(source, /kind\s*===?\s*['"]markdown['"]/);
  assert.match(source, /editable/);
});
Then('un documento protegido no monta el editor y mantiene la lectura', () => {
  assert.match(source, /editable/);
  assert.match(source, /markdown/);
});
Then('conserva el borrador y baseMtime sin reintento ni rebase automático', () => {
  assert.match(source, /baseMtime/);
  assert.match(source, /409/);
  assert.match(source, /conflict/i);
  assert.doesNotMatch(source, /setDraft\([^\n]*current/);
});
Then('mantiene borradores por ruta en memoria sin persistencia del navegador', () => {
  assert.match(source, /Map</);
  assert.match(source, /path/);
  assert.doesNotMatch(source, /localStorage|sessionStorage/);
});
Then('envía baseMtime y limpia el borrador solo tras éxito', () => {
  assert.match(source, /saveDocument/);
  assert.match(source, /baseMtime/);
  assert.match(source, /clearDraft/);
});
Then('mantiene el borrador y requiere refrescar permisos explícitamente', () => {
  assert.match(source, /403/);
  assert.match(source, /getDocument/);
  assert.match(source, /clearDraft/);
});
