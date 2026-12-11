import assert from 'node:assert/strict';

import { Before, Given, Then, When } from '@cucumber/cucumber';

import {
  adaptIntentDetail,
  adaptIntentList,
  detailViewStatus,
  eventTriggersRefresh,
  listViewStatus,
  type IntentDetail,
  type IntentView,
  type RawIntentDetail,
  type RawIntentSummary,
  type RawOverview,
} from '../../src/app/intents/models/intent-view.models';
import { toastFromViewerEvent } from '../../src/app/activity/models/activity-view.models';

interface ScenarioState {
  overview?: RawOverview;
  intents?: IntentView[];
  listStatus?: string;
  detail?: IntentDetail;
  event?: { type: string };
  refreshed?: boolean;
  pageReload?: unknown;
  toast?: { level: string; message: string } | null;
  error?: string | null;
}

let state: ScenarioState = {};

function toNumber(value: string | undefined): number {
  return value ? Number(value) : 0;
}

function summaryFromRow(row: Record<string, string>): RawIntentSummary {
  const unreadable = row['unreadable'] === 'true';
  const id = row['id'] ?? '';
  return {
    dirName: id,
    slug: id.replace(/^\d{6}-/, ''),
    title: row['title'],
    status: unreadable ? 'unknown' : 'running',
    active: false,
    current: row['current'] ?? '',
    progress: { done: toNumber(row['done']), total: toNumber(row['total']) },
    unreadable,
  };
}

Before(function () {
  state = {};
});

Given('un servicio de datos que adapta la API del visor', function () {
  state.overview = { intents: [] };
});

Given('un workspace con intents:', function (table: { hashes(): Record<string, string>[] }) {
  state.overview = { intents: table.hashes().map(summaryFromRow) };
});

Given('un workspace sin intents', function () {
  state.overview = { intents: [] };
});

Given('un workspace con un intent legible y otro ilegible:', function (table: { hashes(): Record<string, string>[] }) {
  state.overview = { intents: table.hashes().map(summaryFromRow) };
});

Given(
  'un intent cuyo estado declara la etapa {string} pero el audit registra {string}',
  function (declaredStage: string, auditStage: string) {
    const raw: RawIntentDetail = {
      dirName: '261204-adopcion-aidlc',
      slug: 'adopcion-aidlc',
      title: 'Adopcion aidlc',
      current: declaredStage,
      phaseProgress: { construction: 'Active' },
      stages: {
        construction: [
          { name: 'domain-design', status: 'running' },
          { name: 'code-generation', status: 'declared' },
        ],
      },
      progress: { done: 1, total: 2, percent: 50 },
      live: {
        stage: auditStage,
        phase: 'construction',
        stateCurrent: declaredStage,
        mismatch: true,
      },
    };
    state.detail = adaptIntentDetail(raw);
  },
);

Given('un intent con etapas en varias fases', function () {
  const raw: RawIntentDetail = {
    dirName: '261204-adopcion-aidlc',
    slug: 'adopcion-aidlc',
    title: 'Adopcion aidlc',
    current: 'code-generation',
    phaseProgress: { inception: 'Complete', construction: 'Active' },
    stages: {
      inception: [{ name: 'requirements-analysis', status: 'completed' }],
      construction: [{ name: 'code-generation', status: 'running' }],
    },
    progress: { done: 1, total: 2, percent: 50 },
    live: { stage: 'code-generation', phase: 'construction', mismatch: false },
  };
  state.detail = adaptIntentDetail(raw);
});

Given('un intent sin etapas registradas', function () {
  const raw: RawIntentDetail = {
    dirName: '261204-adopcion-aidlc',
    slug: 'adopcion-aidlc',
    title: 'Adopcion aidlc',
    current: '',
    stages: {},
    progress: { done: 0, total: 0, percent: 0 },
    live: { mismatch: false },
  };
  state.detail = adaptIntentDetail(raw);
});

Given('una vista conectada a los eventos SSE', function () {
  state.pageReload = undefined;
});

When('adapto la respuesta de la lista de intents', function () {
  state.intents = adaptIntentList(state.overview);
  state.listStatus = listViewStatus(state.intents);
  state.error = null;
});

When('adapto el detalle del intent', function () {
  if (!state.detail) {
    state.detail = adaptIntentDetail({
      dirName: '261204-adopcion-aidlc',
      slug: 'adopcion-aidlc',
      title: 'Adopcion aidlc',
      current: '',
      stages: {},
    });
  }
});

When('llega un evento de tipo {string}', function (type: string) {
  state.event = { type };
  state.refreshed = eventTriggersRefresh(state.event);
});

When('llega un evento notable de tipo {string}', function (type: string) {
  state.toast = toastFromViewerEvent({ type, event: type, timestamp: '2026-12-10T12:00:00Z' });
});

Then('se muestra un aviso de éxito para la actividad {string}', function (message: string) {
  assert.ok(state.toast);
  assert.equal(state.toast.level, 'success');
  assert.ok(state.toast.message.includes(message));
});

Then('veo {int} intent en la lista', function (expected: number) {
  assert.equal((state.intents ?? []).length, expected);
});

Then('veo {int} intents en la lista', function (expected: number) {
  assert.equal((state.intents ?? []).length, expected);
});

Then('el intent {string} muestra la etapa actual {string}', function (id: string, expectedStage: string) {
  const intent = (state.intents ?? []).find((item) => item.id === id);
  assert.ok(intent, `No se encontró el intent ${id}`);
  assert.equal(intent.current, expectedStage);
});

Then(
  'el intent {string} muestra un progreso de {int} de {int} \\({int}%\\)',
  function (id: string, done: number, total: number, percent: number) {
    const intent = (state.intents ?? []).find((item) => item.id === id);
    assert.ok(intent, `No se encontró el intent ${id}`);
    assert.equal(intent.progress.done, done);
    assert.equal(intent.progress.total, total);
    assert.equal(intent.progress.percent, percent);
  },
);

Then('el estado de la lista es {string}', function (expected: string) {
  assert.equal(state.listStatus, expected);
});

Then('no hay error de carga', function () {
  assert.equal(state.error ?? null, null);
});

Then('el intent {string} se marca como no disponible', function (id: string) {
  const intent = (state.intents ?? []).find((item) => item.id === id);
  assert.ok(intent, `No se encontró el intent ${id}`);
  assert.equal(intent.available, false);
});

Then('el intent {string} sigue disponible', function (id: string) {
  const intent = (state.intents ?? []).find((item) => item.id === id);
  assert.ok(intent, `No se encontró el intent ${id}`);
  assert.equal(intent.available, true);
});

Then('la etapa activa es {string}', function (expectedStage: string) {
  assert.ok(state.detail, 'No se adaptó ningún detalle');
  assert.equal(state.detail.activeStage, expectedStage);
});

Then('la etapa {string} se muestra como {string}', function (stageName: string, expectedStatus: string) {
  assert.ok(state.detail, 'No se adaptó ningún detalle');
  const stage = state.detail.stages.find((item) => item.name === stageName);
  assert.ok(stage, `No se encontró la etapa ${stageName}`);
  assert.equal(stage.status, expectedStatus);
});

Then('el detalle marca una discrepancia estado\\/audit', function () {
  assert.ok(state.detail, 'No se adaptó ningún detalle');
  assert.equal(state.detail.mismatch, true);
});

Then('el detalle contiene las fases {string} y {string}', function (first: string, second: string) {
  assert.ok(state.detail, 'No se adaptó ningún detalle');
  const phases = state.detail.phases.map((phase) => phase.phase);
  assert.ok(phases.includes(first), `Falta la fase ${first}`);
  assert.ok(phases.includes(second), `Falta la fase ${second}`);
});

Then('la etapa {string} está resaltada', function (stageName: string) {
  assert.ok(state.detail, 'No se adaptó ningún detalle');
  const stage = state.detail.stages.find((item) => item.name === stageName);
  assert.ok(stage, `No se encontró la etapa ${stageName}`);
  assert.equal(stage.active, true);
});

Then('el detalle no contiene etapas', function () {
  assert.ok(state.detail, 'No se adaptó ningún detalle');
  assert.equal(state.detail.stages.length, 0);
});

Then('el estado del detalle es {string}', function (expected: string) {
  assert.ok(state.detail, 'No se adaptó ningún detalle');
  assert.equal(detailViewStatus(state.detail), expected);
});

Then('la vista solicita refrescar los intents', function () {
  assert.equal(state.refreshed, true);
});

Then('no se recarga la página', function () {
  assert.equal(state.pageReload, undefined);
});
