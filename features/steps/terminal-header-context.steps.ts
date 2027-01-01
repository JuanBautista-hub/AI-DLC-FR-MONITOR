import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type {
  AidlcContext,
  GatePending,
  SystemMetricSample,
} from '../../src/app/terminal/terminal-view/terminal-api.models';
import type { QuickCommand } from '../../src/app/terminal/terminal-view/quick-commands';
import type {
  ContextView,
  GateGroupState,
  QuickCommandsState,
  ReviewArtifactState,
  SystemStatusChipView,
  TerminalGateState,
  TerminalWidthClass,
} from '../../src/app/terminal/terminal-view/terminal-header.models';

type HeaderModels = typeof import('../../src/app/terminal/terminal-view/terminal-header.models');

function models(): HeaderModels {
  // Carga diferida para que el resto de features puedan ejecutarse aunque el modelo aún no exista.
  return require('../../src/app/terminal/terminal-view/terminal-header.models');
}

function gateFor(stage: string): GatePending {
  return {
    id: stage,
    stage,
    artifactPath: `aidlc/spaces/default/intents/261230-demo/construction/${stage}/${stage}.md`,
    artifactExists: true,
  };
}

let sessionActive = false;
let gateState: TerminalGateState = 'ok';
let loading = false;
let gates: GatePending[] = [];
let selectedGateId: string | null = null;
let context: AidlcContext | null = null;
let selectedGate: GatePending | null = null;
let effectiveId: string | null = null;
let groupState: GateGroupState | null = null;
let reviewState: ReviewArtifactState | null = null;
let noticeVisible = false;
let noticeText = '';
let quickState: QuickCommandsState | null = null;
let contextView: ContextView | null = null;
let metrics: SystemMetricSample | null = null;
let chipView: SystemStatusChipView | null = null;
let widthClass: TerminalWidthClass | null = null;
let allowed = false;
let queryParams: Record<string, string> | null = null;
let line = '';
let lineSubmitted: boolean | null = null;
let command: QuickCommand | null = null;

function resetTerminal(): void {
  sessionActive = false;
  gateState = 'ok';
  loading = false;
  gates = [];
  selectedGateId = null;
  context = null;
  selectedGate = null;
  effectiveId = null;
  groupState = null;
  reviewState = null;
  noticeVisible = false;
  noticeText = '';
  quickState = null;
  contextView = null;
  metrics = null;
  chipView = null;
  widthClass = null;
  allowed = false;
  queryParams = null;
  line = '';
  lineSubmitted = null;
  command = null;
}

function manualMode(): boolean {
  return gateState === 'manual';
}

function gatePending(): boolean {
  return sessionActive && gateState === 'ok' && gates.length > 0;
}

function refreshEffective(): void {
  const m = models();
  effectiveId = m.effectiveGateId(gates, sessionActive, gateState, selectedGateId);
  selectedGate = gates.find((gate) => gate.id === effectiveId) ?? null;
}

Given('una terminal sin sesión activa', () => {
  resetTerminal();
});

Given('una terminal sin sesión activa con los Gates {string} y {string}', (first: string, second: string) => {
  resetTerminal();
  gates = [gateFor(first), gateFor(second)];
});

Given('una terminal con sesión activa y sin Gates pendientes', () => {
  resetTerminal();
  sessionActive = true;
  gateState = 'ok';
});

Given('una terminal con sesión activa y el Gate {string}', (stage: string) => {
  resetTerminal();
  sessionActive = true;
  gateState = 'ok';
  gates = [gateFor(stage)];
});

Given('una terminal con sesión activa y los Gates {string} y {string}', (first: string, second: string) => {
  resetTerminal();
  sessionActive = true;
  gateState = 'ok';
  gates = [gateFor(first), gateFor(second)];
});

Given(
  'el contexto AI-DLC del intent {string} con fase {string} y etapa {string}',
  (intent: string, phase: string, stage: string) => {
    context = { intent, phase, stage, status: 'Running', contextState: 'ok' };
  },
);

Given('el estado de Gates es {string}', (state: string) => {
  gateState = state as TerminalGateState;
});

Given('el Gate {string} no tiene artefacto asociado', (stage: string) => {
  gates = gates.map((gate) => (gate.id === stage ? { ...gate, artifactPath: null } : gate));
});

Given('el artefacto del Gate {string} no existe en disco', (stage: string) => {
  gates = gates.map((gate) => (gate.id === stage ? { ...gate, artifactExists: false } : gate));
});

Given('el Gate {string} tiene la ruta de artefacto {string}', (stage: string, path: string) => {
  gates = gates.map((gate) => (gate.id === stage ? { ...gate, artifactPath: path, artifactExists: true } : gate));
});

Given('los Gates pasan a ser {string} y {string}', (first: string, second: string) => {
  gates = [gateFor(first), gateFor(second)];
});

Given('una ventana de {int} píxeles de ancho', (width: number) => {
  widthClass = models().classifyWidthClass(width);
});

Given('unas métricas disponibles de CPU {int}% y RAM {int}%', (cpu: number, ram: number) => {
  metrics = { cpuPct: cpu, ramPct: ram, collectedAt: '2026-01-01T00:00:00Z', available: true };
});

Given('unas métricas no disponibles', () => {
  metrics = null;
});

When('calculo el chip de estado', () => {
  chipView = models().metricsChipState(loading, metrics, widthClass ?? 'wide');
});

Given('los comandos rápidos del catálogo', () => {
  command = null;
});

When('calculo el estado de la cabecera', () => {
  const m = models();
  refreshEffective();
  groupState = m.gateGroupState(gates, sessionActive, gateState, manualMode());
  reviewState = m.reviewArtifactState(selectedGate, sessionActive, gateState);
  noticeVisible = m.noticeVisible(sessionActive, gateState, gates.length);
  noticeText = m.buildNoticeText(sessionActive, gateState, gates.length);
  quickState = m.quickCommandsState(sessionActive, gatePending(), gateState, manualMode());
  contextView = m.contextLines(loading, context);
});

When('selecciono explícitamente el Gate {string}', (stage: string) => {
  selectedGateId = stage;
});

When('calculo la selección efectiva de Gate', () => {
  refreshEffective();
});

When('calculo el aviso', () => {
  const m = models();
  noticeVisible = m.noticeVisible(sessionActive, gateState, gates.length);
  noticeText = m.buildNoticeText(sessionActive, gateState, gates.length);
});

When('calculo la habilitación de las respuestas rápidas', () => {
  quickState = models().quickCommandsState(sessionActive, gatePending(), gateState, manualMode());
});

When('intento abrir el artefacto del Gate seleccionado', () => {
  const m = models();
  if (!selectedGate) {
    allowed = false;
    queryParams = null;
    return;
  }
  const path = m.normalizeArtifactPath(selectedGate.artifactPath ?? '');
  allowed = m.isArtifactPathAllowed(path);
  queryParams = allowed ? m.artifactQueryParams(path, context, selectedGate) : null;
});

When('el contexto AI-DLC está sin intent activo', () => {
  context = { intent: null, phase: null, stage: null, status: null, contextState: 'no-intent' };
});

When('el contexto AI-DLC es ilegible', () => {
  context = { intent: null, phase: null, stage: null, status: null, contextState: 'unreadable' };
});

When('calculo el contexto', () => {
  contextView = models().contextLines(loading, context);
});

When('consulto el comando rápido {string}', (label: string) => {
  const m = models();
  command = m.QUICK_COMMAND_BAR_COMMANDS.find((candidate) => candidate.label === label) ?? null;
  assert.ok(command, `No existe el comando rápido ${label}`);
});

When('compruebo la línea {string} como envío de Request Changes', (value: string) => {
  line = value;
  lineSubmitted = models().isRequestChangesSubmitted(line);
});

Then('el texto de Gates es {string}', (expected: string) => {
  assert.equal(groupState?.label, expected);
});

Then('el aviso no está visible', () => {
  assert.equal(noticeVisible, false);
  assert.equal(noticeText, '');
});

Then('el aviso visible tiene el texto {string}', (expected: string) => {
  assert.equal(noticeVisible, true);
  assert.equal(noticeText, expected);
});

Then('las respuestas rápidas están habilitadas', () => {
  assert.equal(quickState?.enabled, true);
});

Then('las respuestas rápidas están deshabilitadas con el tooltip {string}', (expected: string) => {
  assert.equal(quickState?.enabled, false);
  assert.equal(quickState?.tooltip, expected);
});

Then('"Revisar artefacto" está deshabilitado con el tooltip {string}', (expected: string) => {
  assert.equal(reviewState?.enabled, false);
  assert.equal(reviewState?.tooltip, expected);
});

Then('"Revisar artefacto" está habilitado con la etiqueta {string}', (expected: string) => {
  assert.equal(reviewState?.enabled, true);
  assert.equal(reviewState?.ariaLabel, expected);
});

Then('la selección efectiva de Gate es {string}', (expected: string) => {
  assert.equal(effectiveId, expected);
});

Then('los chips de Gate son {string} y {string}', (first: string, second: string) => {
  const m = models();
  assert.deepEqual(
    gates.map((gate) => m.buildGateChipLabel(gate.stage)),
    [first, second],
  );
});

Then('la etiqueta del chip del Gate {string} es {string}', (stage: string, expected: string) => {
  assert.equal(models().buildGateChipLabel(stage), expected);
});

Then('el tooltip del chip del Gate {string} es {string}', (stage: string, expected: string) => {
  assert.equal(models().gateTooltip(stage), expected);
});

Then('la línea principal del contexto es {string}', (expected: string) => {
  assert.equal(contextView?.primary, expected);
});

Then('la línea secundaria del contexto es {string}', (expected: string) => {
  assert.equal(contextView?.secondary, expected);
});

Then('la ruta abierta es {string}', (expected: string) => {
  assert.equal(queryParams?.['path'], expected);
});

Then('la navegación es a {string} con retorno a {string}', (target: string, returnTo: string) => {
  assert.equal(models().ARTIFACT_NAVIGATION_PATH, target);
  assert.equal(queryParams?.['returnTo'], returnTo);
});

Then(
  'los parámetros de navegación incluyen intent {string}, fase {string} y etapa {string}',
  (intent: string, phase: string, stage: string) => {
    assert.equal(queryParams?.['intent'], intent);
    assert.equal(queryParams?.['phase'], phase);
    assert.equal(queryParams?.['stage'], stage);
  },
);

Then('la ruta no está permitida y no hay navegación', () => {
  assert.equal(allowed, false);
  assert.equal(queryParams, null);
});

Then('el comando rápido envía {string} con la etiqueta accesible {string}', (text: string, aria: string) => {
  const m = models();
  assert.ok(command);
  assert.equal(command?.mode, 'send');
  assert.equal(command?.text, text);
  assert.equal(m.quickCommandAriaLabel(command!), aria);
});

Then(
  'el comando rápido inserta el prefijo {string} con la etiqueta accesible {string}',
  (prefix: string, aria: string) => {
    const m = models();
    assert.ok(command);
    assert.equal(command?.mode, 'insert');
    assert.equal(command?.text, prefix);
    assert.equal(m.quickCommandAriaLabel(command!), aria);
  },
);

Then('la línea no es un envío de Request Changes', () => {
  assert.equal(lineSubmitted, false);
});

Then('la línea es un envío de Request Changes', () => {
  assert.equal(lineSubmitted, true);
});

Then('la clase de ancho es {string}', (expected: string) => {
  assert.equal(widthClass, expected);
});

Then('el texto del chip de estado es {string}', (expected: string) => {
  assert.equal(chipView?.text, expected);
});

Then('la etiqueta accesible del chip de estado es {string}', (expected: string) => {
  assert.equal(chipView?.ariaLabel, expected);
});

Then('el tooltip del chip de estado es {string}', (expected: string) => {
  assert.equal(chipView?.tooltip, expected);
});
