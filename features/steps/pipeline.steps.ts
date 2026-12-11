import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { Before, Given, Then, When } from '@cucumber/cucumber';

import {
  adaptIntentDetail,
  adaptStageFiles,
  eventTriggersRefresh,
  isSafeDocumentPath,
  type DocumentKind,
  type IntentDetail,
  type RawStageFile,
  type StageArtifact,
  type ViewStatus,
} from '../../src/app/intents/models/intent-view.models';
import {
  artifactsViewStatus,
  groupStagesByPhase,
  pipelineViewStatus,
  stageStatusLabel,
  type PhaseGroup,
} from '../../src/app/pipeline/models/pipeline-view.models';
import {
  calculatePipelineMetrics,
  type PipelineTimingEvent,
  type StageTimingStatus,
} from '../../src/app/pipeline/models/pipeline-timing.models';
import { documentViewStatus, renderMarkdown } from '../../src/app/document/models/document-view.models';

interface ScenarioState {
  detail?: IntentDetail;
  groups?: PhaseGroup[];
  pipelineStatus?: ViewStatus;
  activeStage?: string;
  refreshed?: boolean;
  pageReload?: unknown;
  artifacts?: StageArtifact[];
  artifactStatus?: ViewStatus;
  markdown?: string;
  documentPath?: string;
  documentStatus?: ViewStatus;
  documentHtml?: string;
  timingEvents?: PipelineTimingEvent[];
  timingNow?: number;
  pipelineMetrics?: ReturnType<typeof calculatePipelineMetrics>;
  rootSelector?: string;
  mountedRootSelector?: string;
}

let state: ScenarioState = {};

function stage(
  name: string,
  phase: string,
  status: string,
): { name: string; status: string } {
  return { name, status };
}

function buildDetail(
  stages: Record<string, ReadonlyArray<{ name: string; status: string }>>,
  liveStage: string,
  declaredStage = liveStage,
): IntentDetail {
  return adaptIntentDetail({
    dirName: '261204-adopcion-aidlc',
    slug: 'adopcion-aidlc',
    title: 'Adopcion aidlc',
    current: declaredStage,
    stages,
    live: { stage: liveStage, phase: 'construction', stateCurrent: declaredStage },
  });
}

function stagesOf(groups: readonly PhaseGroup[]) {
  return groups.flatMap((group) => group.stages);
}

Before(function () {
  state = {};
});

Given('un adaptador de pipeline y documento del visor', function () {
  state.pageReload = undefined;
});

Given(
  'un intent con etapas en las fases {string} y {string}',
  function (firstPhase: string, secondPhase: string) {
    state.detail = buildDetail(
      {
        [firstPhase]: [stage('requirements-analysis', firstPhase, 'completed')],
        [secondPhase]: [stage('code-generation', secondPhase, 'running')],
      },
      'code-generation',
    );
  },
);

When('agrupo las etapas del pipeline', function () {
  assert.ok(state.detail, 'No se construyó ningún intent');
  state.groups = groupStagesByPhase(state.detail.stages);
  state.pipelineStatus = pipelineViewStatus(state.detail.stages);
});

Then(
  'las fases del pipeline están en el orden {string}, {string}',
  function (firstPhase: string, secondPhase: string) {
    const phases = (state.groups ?? []).map((group) => group.phase);
    assert.deepEqual(phases, [firstPhase, secondPhase]);
  },
);

Then(
  'la etapa {string} se etiqueta como {string}',
  function (name: string, label: string) {
    const found = stagesOf(state.groups ?? []).find((item) => item.name === name);
    assert.ok(found, `No se encontró la etapa ${name}`);
    assert.equal(stageStatusLabel(found.status), label);
  },
);

Then('el estado del pipeline es {string}', function (expected: string) {
  assert.equal(state.pipelineStatus, expected);
});

Given(
  'un intent con una etapa de estado {string}',
  function (rawStatus: string) {
    state.detail = buildDetail(
      {
        construction: [
          stage('code-generation', 'construction', 'running'),
          stage('mystery-stage', 'construction', rawStatus),
        ],
      },
      'code-generation',
    );
  },
);

Then(
  'el timeline sigue mostrando la etapa {string}',
  function (name: string) {
    assert.ok(
      stagesOf(state.groups ?? []).some((item) => item.name === name),
      `El timeline no muestra la etapa ${name}`,
    );
  },
);

Given(
  'un intent con la etapa activa {string}',
  function (stageName: string) {
    state.detail = buildDetail(
      { construction: [stage(stageName, 'construction', 'running')] },
      stageName,
    );
  },
);

When(
  'llega un evento SSE de tipo {string} y el audit registra la etapa {string}',
  function (type: string, auditStage: string) {
    state.refreshed = eventTriggersRefresh({ type });
    state.detail = buildDetail(
      {
        construction: [
          stage('domain-design', 'construction', 'declared'),
          stage(auditStage, 'construction', 'running'),
        ],
      },
      auditStage,
      'domain-design',
    );
    state.groups = groupStagesByPhase(state.detail.stages);
    const active = stagesOf(state.groups).find((item) => item.active);
    state.activeStage = active?.name ?? state.detail.activeStage;
  },
);

Then(
  'la etapa activa del pipeline es {string}',
  function (expected: string) {
    assert.equal(state.activeStage, expected);
  },
);

Then('el timeline se actualiza sin recargar la página', function () {
  assert.equal(state.refreshed, true);
  assert.equal(state.pageReload, undefined);
});

Given(
  'una etapa con los artefactos:',
  function (table: { hashes(): Record<string, string>[] }) {
    const files: RawStageFile[] = table.hashes().map((row) => ({
      unit: 'u2-pipeline-document',
      name: row['name'] ?? '',
      path: row['path'] ?? '',
      size: 1024,
      mtimeMs: 0,
    }));
    state.artifacts = adaptStageFiles({ files });
  },
);

When('adapto los artefactos de la etapa', function () {
  state.artifacts = state.artifacts ?? [];
  state.artifactStatus = artifactsViewStatus(state.artifacts);
});

Given('una etapa sin archivos', function () {
  state.artifacts = adaptStageFiles({ files: [] });
});

Then(
  'veo {int} artefactos en la etapa',
  function (expected: number) {
    assert.equal((state.artifacts ?? []).length, expected);
  },
);

Then(
  'el artefacto {string} es de tipo {string}',
  function (name: string, expectedKind: string) {
    const found = (state.artifacts ?? []).find((item) => item.name === name);
    assert.ok(found, `No se encontró el artefacto ${name}`);
    assert.equal(found.kind, expectedKind as DocumentKind);
  },
);

Then('el estado de los artefactos es {string}', function (expected: string) {
  assert.equal(state.artifactStatus, expected);
});

Given(
  'un documento Markdown con contenido:',
  function (content: string) {
    state.markdown = content;
  },
);

When('abro el documento {string}', function (path: string) {
  state.documentPath = path;
  state.documentStatus = documentViewStatus(state.markdown ?? '');
  state.documentHtml = renderMarkdown(state.markdown ?? '');
});

Given(
  'un documento en una ruta no permitida {string}',
  function (path: string) {
    state.documentPath = path;
  },
);

When('intento abrir el documento', function () {
  const path = state.documentPath ?? '';
  state.documentStatus = isSafeDocumentPath(path) ? documentViewStatus(state.markdown ?? '') : 'error';
});

Then('el documento se marca como {string}', function (expected: string) {
  assert.equal(state.documentStatus, expected);
});

Then(
  'el HTML renderizado contiene {string}',
  function (expected: string) {
    assert.ok(
      (state.documentHtml ?? '').includes(expected),
      `El HTML renderizado no contiene ${expected}`,
    );
  },
);

Then(
  'el HTML renderizado escapa el script como {string}',
  function (escaped: string) {
    const html = state.documentHtml ?? '';
    assert.ok(html.includes(escaped), `El HTML no contiene ${escaped}`);
    assert.ok(!html.includes('<script>'), 'El HTML no debe contener un script ejecutable');
  },
);

Then('el aviso indica que el documento no está disponible', function () {
  assert.equal(state.documentStatus, 'error');
  assert.equal(isSafeDocumentPath(state.documentPath ?? ''), false);
});

Given(
  'un historial de auditoría con una etapa activa y un workflow iniciado',
  function (table: { hashes(): Record<string, string>[] }) {
    state.timingEvents = table.hashes().map(timingEvent);
  },
);

Given(
  'un historial de auditoría con una etapa completada y un workflow cerrado',
  function (table: { hashes(): Record<string, string>[] }) {
    state.timingEvents = table.hashes().map(timingEvent);
  },
);

Given(
  'un historial de auditoría con marcas ambiguas para la etapa {string}',
  function (stageName: string) {
    state.timingEvents = [
      timingEvent({ time: '2026-12-11T10:01:00Z', event: 'STAGE_STARTED', phase: 'construction', stage: stageName }),
      timingEvent({ time: '2026-12-11T10:02:00Z', event: 'STAGE_STARTED', phase: 'construction', stage: stageName }),
    ];
  },
);

Given(
  'un historial de auditoría con una mención de archivo sin operación explícita',
  function (table: { hashes(): Record<string, string>[] }) {
    state.timingEvents = table.hashes().map(timingEvent);
  },
);

When('calculo las métricas del pipeline a las {string}', function (now: string) {
  state.timingNow = Date.parse(now);
  state.pipelineMetrics = calculatePipelineMetrics(
    state.timingEvents ?? [],
    [
      { phase: 'construction', name: 'code-generation' },
      { phase: 'construction', name: 'build-and-test' },
    ],
    'construction:code-generation',
    true,
    state.timingNow,
  );
});

Then(
  'la etapa {string} lleva {int} milisegundos transcurridos',
  function (stageId: string, elapsedMs: number) {
    assert.equal(state.pipelineMetrics?.stages[stageId]?.elapsedMs, elapsedMs);
  },
);

Then(
  'el workflow lleva {int} milisegundos transcurridos',
  function (elapsedMs: number) {
    assert.equal(state.pipelineMetrics?.workflow.elapsedMs, elapsedMs);
  },
);

Then(
  'la duración de la etapa {string} está {string}',
  function (stageId: string, status: string) {
    assert.equal(state.pipelineMetrics?.stages[stageId]?.status, status as StageTimingStatus);
    assert.equal(state.pipelineMetrics?.stages[stageId]?.elapsedMs, null);
  },
);

Then('el último archivo registrado es {string}', function (expectedPath: string) {
  assert.equal(state.pipelineMetrics?.latestFile?.path, expectedPath);
  assert.equal(state.pipelineMetrics?.latestFile?.time, '2026-12-11T10:04:00Z');
});

Then('el contexto del último archivo pertenece a {string}', function (expected: string) {
  const file = state.pipelineMetrics?.latestFile;
  assert.equal(`${file?.phase}:${file?.stage}`, expected);
  assert.equal(file?.unit, 'u1-demo');
});

Then('no hay archivo en curso verificado', function () {
  assert.equal(state.pipelineMetrics?.activeFile, null);
});

function timingEvent(row: Record<string, string>): PipelineTimingEvent {
  const fields: Record<string, string> = {};
  if (row.phase) fields.Phase = row.phase;
  if (row.stage) fields.Stage = row.stage;
  if (row.unit) fields.Unit = row.unit;
  if (row.file) fields.File = row.file;
  return { time: row.time ?? '', event: row.event ?? '', fields };
}

Given(
  'que el componente raíz Angular se registra con el selector {string}',
  function (selector: string) {
    state.rootSelector = selector;
  },
);

When('verifico el elemento raíz en {string}', function (indexPath: string) {
  const html = readFileSync(resolve(indexPath), 'utf8');
  const selector = state.rootSelector ?? '';
  state.mountedRootSelector = new RegExp(`<${selector}(?:\\s|>)`).test(html) ? selector : '';
});

Then('el documento monta el selector {string}', function (expected: string) {
  assert.equal(state.mountedRootSelector, expected);
});
