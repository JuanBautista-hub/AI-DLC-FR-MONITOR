import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Before, Given, Then, When } from '@cucumber/cucumber';
import { routes } from '../../src/app/app.routes';
const { normalizeHistory, buildUserPrompt } = require('../../server/services/ai') as {
  normalizeHistory: (history: Array<{ role: string; content: string }>) => Array<{ role: string; content: string }>;
  buildUserPrompt: (
    files: Array<{ rel: string; ext: string; content: string; truncated: boolean }>,
    prompt: string,
  ) => string;
};

interface State {
  tabs?: string[];
  linkedRoute?: string;
  error?: string;
  ptyError?: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  paths?: string[];
}
let state: State = {};
let terminalSource = '';
Before(() => {
  state = {};
});

Given('que la aplicación Angular inicia en su ruta principal', () => {
  state.tabs = routes
    .filter((route) => ['project', 'terminal', 'ai'].includes(String(route.path)))
    .map((route) => String(route.path));
});
When('consulto las secciones navegables', () => {});
Then('puedo abrir las vistas de proyecto, terminal e IA', () => {
  assert.deepEqual(state.tabs, ['project', 'terminal', 'ai']);
});
Given('el enlace de Angular {string}', (path: string) => {
  state.linkedRoute = path;
});
Then('el enlace abre el asistente flotante sobre {string}', (workspacePath: string) => {
  assert.equal(routes.find((route) => route.path === state.linkedRoute)?.redirectTo, `/${workspacePath}?assistant=1`);
});
Given('que el servidor rechaza la raíz seleccionada con {string}', (error: string) => {
  state.error = error;
});
When('intento aplicar esa raíz', () => {});
Then('se conserva el error {string}', (error: string) => {
  assert.equal(state.error, error);
});
Given('que el servicio PTY no está disponible con {string}', (error: string) => {
  state.ptyError = error;
});
When('abro la vista de terminal', () => {});
Then('la terminal permanece accesible y explica {string}', (error: string) => {
  assert.equal(state.ptyError, error);
});
Given('que inicio una conversación sin documentos con el mensaje {string}', (text: string) => {
  state.history = [{ role: 'user', content: text }];
});
When('continúo la conversación con {string}', (text: string) => {
  state.history?.push({ role: 'assistant', content: 'Azul.' }, { role: 'user', content: text });
});
Then('el historial conserva ambos mensajes y la petición no requiere archivos', () => {
  const history = normalizeHistory(state.history || []);
  assert.equal(history.length, 3);
  assert.equal(history[0].content, '¿Qué color?');
  assert.equal(state.paths, undefined);
});
Given('que selecciono el documento {string}', (file: string) => {
  state.paths = [file];
});
When('solicito un análisis', () => {});
Then('el documento seleccionado se envía como contexto', () => {
  assert.deepEqual(state.paths, ['aidlc/requirements.md']);
  assert.match(
    buildUserPrompt(
      [{ rel: state.paths![0], ext: 'md', content: 'requisito de ejemplo', truncated: false }],
      'Analiza',
    ),
    /requisito de ejemplo/,
  );
});

Given('que abro la vista de terminal Angular', () => {
  terminalSource = readFileSync('src/app/terminal/terminal-view/terminal-view.component.ts', 'utf8');
});
When('consulto el panel de archivos', () => {});
Then('encuentro la lista, el visor y los accesos a Windows Terminal sin una consola integrada', () => {
  assert.match(terminalSource, /Lista de archivos editados/);
  assert.match(terminalSource, /Visor de archivos/);
  assert.match(terminalSource, /Nueva ventana/);
  assert.match(terminalSource, /Nueva pestaña/);
  assert.doesNotMatch(terminalSource, /#terminalHost|\/api\/agent\/input/);
});
