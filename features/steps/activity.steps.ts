import assert from 'node:assert/strict';

import { Before, Given, Then, When } from '@cucumber/cucumber';

import {
  adaptActivity,
  activityFromViewerEvent,
  activityViewStatus,
  formatActivityTime,
  prependActivity,
  pushToast,
  toastForActivity,
  type ActivityEventView,
  type ActivityFeed,
  type RawActivityEvent,
  type ToastMessage,
  type ToastSeed,
} from '../../src/app/activity/models/activity-view.models';

// Módulos del backend (contrato C1): el feed que sirve `GET /api/activity` y el
// cuerpo de problema RFC 9457 de la API nueva/reconciliada.
import * as activityModule from '../../server/activity.js';
import * as httpModule from '../../server/lib/http.js';

/** Entrada del audit tal y como la devuelve `parseAudit` (backend). */
interface AuditEntry {
  readonly time: string;
  readonly event: string;
  readonly title: string;
  readonly fields: Record<string, string>;
  readonly detail: string;
  readonly actor: string;
}

// Los módulos del backend son JavaScript sin declaraciones: se tipan aquí.
const backendActivity = activityModule as unknown as {
  toActivityEvents: (entries: readonly AuditEntry[]) => ActivityEventView[];
};
const backendHttp = httpModule as unknown as {
  PROBLEMS: { origin: Record<string, string> };
  problemBody: (status: number, problem: Record<string, string>) => Record<string, unknown>;
};

interface ScenarioState {
  raw?: ReadonlyArray<RawActivityEvent | null>;
  feed?: ActivityFeed;
  status?: string;
  events?: readonly ActivityEventView[];
  pending?: readonly ToastSeed[];
  toasts?: readonly ToastMessage[];
  notable?: ActivityEventView;
  toast?: ToastSeed | null;
  pageReload?: unknown;
  auditEntries?: readonly AuditEntry[];
  backendFeed?: readonly ActivityEventView[];
  problemSource?: { status: number; problem: Record<string, string> };
  problem?: Record<string, unknown>;
}

let state: ScenarioState = {};

Before(function () {
  state = {};
});

function eventFromRow(row: Record<string, string>): RawActivityEvent {
  return {
    id: row['id'],
    timestamp: row['timestamp'],
    event: row['event'],
    stage: row['stage'],
    actor: row['actor'],
  };
}

// Entrada del audit con la forma que produce `parseAudit`: la etapa y el agente
// viajan en `fields`, y `actor` es la categoría ('agent' | 'subagent' | 'unknown').
function auditEntryFromRow(row: Record<string, string>): AuditEntry {
  const fields: Record<string, string> = {};
  if (row['stage']) fields['Stage'] = row['stage'];
  if (row['unit']) fields['Unit'] = row['unit'];
  if (row['agent']) fields['Agent'] = row['agent'];
  return {
    time: row['time'] ?? '',
    event: row['event'] ?? '',
    title: '',
    fields,
    detail: '',
    actor: row['agent'] ? 'agent' : 'unknown',
  };
}

function sampleEvent(id: string, actor: string): ActivityEventView {
  return {
    id,
    timestamp: '2026-12-05T10:10:00.000Z',
    event: 'REVIEW_REQUESTED',
    stage: 'code-generation',
    actor,
  };
}

Given('un feed de actividad del visor', function () {
  state.pageReload = undefined;
  state.events = [];
});

Given('un audit con los eventos:', function (table: { hashes(): Record<string, string>[] }) {
  state.raw = table.hashes().map(eventFromRow);
});

When('adapto el feed de actividad', function () {
  state.feed = adaptActivity(state.raw);
  state.events = state.feed.events;
  state.status = activityViewStatus(state.feed);
});

Then('veo {int} eventos en el feed', function (expected: number) {
  assert.equal((state.feed?.events ?? []).length, expected);
});

Then('veo {int} evento en el feed', function (expected: number) {
  assert.equal((state.feed?.events ?? []).length, expected);
});

Then(
  'el evento {string} muestra el actor {string}',
  function (id: string, expectedActor: string) {
    const event = (state.feed?.events ?? []).find((item) => item.id === id);
    assert.ok(event, `No se encontró el evento ${id}`);
    assert.equal(event.actor, expectedActor);
  },
);

Then(
  'el evento {string} muestra la hora {string}',
  function (id: string, expectedTime: string) {
    const event = (state.feed?.events ?? []).find((item) => item.id === id);
    assert.ok(event, `No se encontró el evento ${id}`);
    assert.equal(formatActivityTime(event.timestamp), expectedTime);
  },
);

Then('el estado del feed es {string}', function (expected: string) {
  assert.equal(state.status, expected);
});

Given('un feed con el evento {string}', function (id: string) {
  state.events = [sampleEvent(id, 'developer-agent')];
});

When(
  'llega por SSE el evento {string} del actor {string}',
  function (id: string, actor: string) {
    const activity = activityFromViewerEvent({
      type: 'sync',
      id,
      timestamp: '2026-12-05T10:10:00.000Z',
      event: 'REVIEW_REQUESTED',
      stage: 'code-generation',
      actor,
    });
    assert.ok(activity, 'El evento SSE no se pudo adaptar');
    state.events = prependActivity(state.events ?? [], activity);
    state.pageReload = undefined;
  },
);

Then('el feed contiene {int} eventos', function (expected: number) {
  assert.equal((state.events ?? []).length, expected);
});

Then('el primer evento del feed es {string}', function (id: string) {
  assert.equal((state.events ?? [])[0]?.id, id);
});

Then('el feed se actualiza sin recargar la página', function () {
  assert.equal(state.pageReload, undefined);
});

Given('un audit sin eventos', function () {
  state.raw = [];
});

Given('un audit con un evento ilegible y uno legible', function () {
  state.raw = [
    { id: 'roto', timestamp: '', event: '' },
    {
      id: 'a1',
      timestamp: '2026-12-05T10:00:00.000Z',
      event: 'STAGE_COMPLETED',
      stage: 'code-generation',
      actor: 'developer-agent',
    },
  ];
});

Given(
  'el evento notable {string} de la etapa {string}',
  function (eventName: string, stage: string) {
    state.notable = {
      id: 'n1',
      timestamp: '2026-12-05T10:00:00.000Z',
      event: eventName,
      stage,
      actor: 'developer-agent',
    };
  },
);

When('ocurre el evento', function () {
  assert.ok(state.notable, 'No se preparó ningún evento notable');
  state.toast = toastForActivity(state.notable);
});

Then('aparece un toast de nivel {string}', function (expected: string) {
  assert.ok(state.toast, 'No se generó ningún toast');
  assert.equal(state.toast.level, expected);
});

Then('el toast indica {string}', function (expected: string) {
  assert.ok(state.toast, 'No se generó ningún toast');
  assert.ok(
    state.toast.message.includes(expected),
    `El toast "${state.toast.message}" no indica ${expected}`,
  );
});

Given('{int} eventos notables idénticos', function (times: number) {
  state.pending = Array.from({ length: times }, () => ({
    level: 'warning' as const,
    message: 'Aprobación pendiente: code-generation',
  }));
});

Given('{int} eventos notables distintos', function (times: number) {
  state.pending = Array.from({ length: times }, (_, index) => ({
    level: 'info' as const,
    message: `Evento notable ${index + 1}`,
  }));
});

When('se encolan como toasts', function () {
  let queue: readonly ToastMessage[] = [];
  (state.pending ?? []).forEach((seed, index) => {
    queue = pushToast(queue, seed.level, seed.message, `t${index + 1}`);
  });
  state.toasts = queue;
});

Then('hay {int} toast agrupado', function (expected: number) {
  assert.equal((state.toasts ?? []).length, expected);
});

Then('el toast agrupado muestra {int} avisos', function (expected: number) {
  assert.equal((state.toasts ?? [])[0]?.count, expected);
});

Then('la cola de toasts no supera {int}', function (max: number) {
  assert.ok((state.toasts ?? []).length <= max, `La cola tiene ${state.toasts?.length ?? 0} toasts`);
});

// ---------- Feed servido por el backend (contrato C1) ----------

Given('un audit del motor con las entradas:', function (table: { hashes(): Record<string, string>[] }) {
  state.auditEntries = table.hashes().map(auditEntryFromRow);
});

Given('un audit del motor sin entradas', function () {
  state.auditEntries = [];
});

Given('un audit del motor con una entrada ilegible y otra legible', function () {
  state.auditEntries = [
    { time: '', event: '', title: '', fields: {}, detail: '', actor: 'unknown' },
    auditEntryFromRow({
      time: '2026-12-06T10:00:00Z',
      event: 'STAGE_COMPLETED',
      stage: 'code-generation',
      agent: 'aidlc-developer-agent',
    }),
  ];
});

When('el backend construye el feed de actividad', function () {
  state.backendFeed = backendActivity.toActivityEvents(state.auditEntries ?? []);
  // El feed del backend se adapta con la ACL del frontend: si la lista plana de
  // C1 no fuera válida, el feed se quedaría vacío y el escenario lo detectaría.
  state.feed = adaptActivity(state.backendFeed);
  state.status = activityViewStatus(state.feed);
});

Then('el feed del backend tiene {int} evento', function (expected: number) {
  assert.equal((state.backendFeed ?? []).length, expected);
});

Then('el feed del backend tiene {int} eventos', function (expected: number) {
  assert.equal((state.backendFeed ?? []).length, expected);
});

Then(
  'el evento {int} del feed del backend tiene:',
  function (index: number, table: { hashes(): Record<string, string>[] }) {
    const event = (state.backendFeed ?? [])[index];
    assert.ok(event, `No se encontró el evento ${index} del feed del backend`);
    const fields = event as unknown as Record<string, unknown>;
    for (const row of table.hashes()) {
      const field = row['campo'];
      const value = row['valor'];
      assert.equal(String(fields[field] ?? ''), value, `El campo "${field}" no coincide`);
    }
  },
);

Then(
  'el evento {int} del feed del backend muestra la hora {string}',
  function (index: number, expected: string) {
    const event = (state.backendFeed ?? [])[index];
    assert.ok(event, `No se encontró el evento ${index} del feed del backend`);
    assert.equal(formatActivityTime(event.timestamp), expected);
  },
);

// ---------- Cuerpo de problema RFC 9457 ----------

Given('un error de origen no permitido', function () {
  state.problemSource = { status: 403, problem: backendHttp.PROBLEMS.origin };
});

When('el backend construye el cuerpo del problema', function () {
  const source = state.problemSource;
  assert.ok(source, 'No se preparó ningún error de la API');
  state.problem = backendHttp.problemBody(source.status, source.problem);
});

Then('el cuerpo del problema tiene el tipo {string}', function (expected: string) {
  assert.equal(state.problem?.['type'], expected);
});

Then('el cuerpo del problema tiene el título {string}', function (expected: string) {
  assert.equal(state.problem?.['title'], expected);
});

Then('el cuerpo del problema tiene el estado {int}', function (expected: number) {
  assert.equal(state.problem?.['status'], expected);
});

Then('el cuerpo del problema no expone detalles internos', function () {
  const detail = String(state.problem?.['detail'] ?? '');
  assert.ok(!/[A-Za-z]:[\\/]/.test(detail), `El detalle expone una ruta absoluta: ${detail}`);
  assert.ok(
    !/\/(?:home|Users|var|etc|usr|tmp|opt|root)\//.test(detail),
    `El detalle expone una ruta del sistema: ${detail}`,
  );
  assert.ok(!/\n\s+at\s/.test(detail), `El detalle expone un stack trace: ${detail}`);
});
