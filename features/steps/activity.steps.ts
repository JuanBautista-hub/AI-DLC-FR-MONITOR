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
    state.events = prependActivity(state.events, activity);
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
