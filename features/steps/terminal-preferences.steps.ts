import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type {
  CommandHistoryEntry,
  TerminalPreferences,
} from '../../src/app/terminal/terminal-view/terminal-preferences.models';

type PreferencesModels = typeof import('../../src/app/terminal/terminal-view/terminal-preferences.models');

function models(): PreferencesModels {
  // Carga diferida para que los escenarios de allowlist puedan ejecutarse sin el modelo de preferencias.
  return require('../../src/app/terminal/terminal-view/terminal-preferences.models');
}

let space: unknown;
let project: unknown;
let key = '';
let history: CommandHistoryEntry[] = [];
let raw = '';
let parsed: TerminalPreferences = { lastLauncher: null, updatedAt: null, history: [] };
let serialized = '';
let preferences: TerminalPreferences = parsed;

Given('que el space es {string} y el proyecto es {string}', (s: string, p: string) => {
  space = s;
  project = p;
});

Given('que el space está ausente y el proyecto también', () => {
  space = undefined;
  project = undefined;
});

When('calculo la clave de preferencias', () => {
  key = models().buildStorageKey(space, project);
});

Then('la clave es {string}', (expected: string) => {
  assert.equal(key, expected);
});

Given('un historial con 20 comandos numerados del 1 al 20', () => {
  history = [];
  for (let i = 1; i <= 20; i += 1) {
    history = models().addHistoryEntry(history, `comando-${i}`, `2026-01-01T00:00:${String(i).padStart(2, '0')}Z`);
  }
});

Given('un historial vacío', () => {
  history = [];
});

When('añado el comando {string}', (command: string) => {
  history = models().addHistoryEntry(history, command, '2026-01-01T01:00:00Z');
});

Then('el historial tiene {int} entradas', (count: number) => {
  assert.equal(history.length, count);
});

Then('la primera entrada es {string}', (command: string) => {
  assert.equal(history[0]?.command, command);
});

Then('la última entrada es {string}', (command: string) => {
  assert.equal(history[history.length - 1]?.command, command);
});

Given('el contenido almacenado {string}', (content: string) => {
  raw = content;
});

Given('el contenido almacenado con último lanzador {string} e historial inválido', (launcher: string) => {
  raw = JSON.stringify({ lastLauncher: launcher, updatedAt: '2026-01-01T00:00:00Z', history: 'corrupto' });
});

When('analizo las preferencias', () => {
  parsed = models().parsePreferences(raw);
});

Then('el último lanzador es nulo y el historial está vacío', () => {
  assert.equal(parsed.lastLauncher, null);
  assert.equal(parsed.history.length, 0);
});

Then('el último lanzador es {string}', (launcher: string) => {
  assert.equal(parsed.lastLauncher, launcher);
});

Then('el historial está vacío', () => {
  assert.equal(parsed.history.length, 0);
});

Given(
  'unas preferencias con último lanzador {string}, salida {string} y archivos',
  (launcher: string, output: string) => {
    const m = models();
    preferences = m.setLastLauncher(m.emptyPreferences(), launcher, '2026-01-01T00:00:00Z');
    (preferences as unknown as Record<string, unknown>)['output'] = output;
    (preferences as unknown as Record<string, unknown>)['files'] = ['archivo.md'];
  },
);

When('serializo las preferencias', () => {
  serialized = models().serializePreferences(preferences);
});

Then('el contenido serializado no incluye {string} ni {string}', (first: string, second: string) => {
  assert.equal(serialized.includes(first), false);
  assert.equal(serialized.includes(second), false);
});

Then('el último lanzador serializado es {string}', (launcher: string) => {
  const restored = JSON.parse(serialized) as { lastLauncher: string | null };
  assert.equal(restored.lastLauncher, launcher);
});
