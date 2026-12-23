import '@angular/compiler';

import assert from 'node:assert/strict';

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { After, Before, Given, Then, When } from '@cucumber/cucumber';
import { Subject, of, throwError, type Observable } from 'rxjs';

import * as remindersModule from '../../server/services/pre-construction-reminders.js';
import { adaptIntentDetail, type ViewerEvent } from '../../src/app/intents/models/intent-view.models';
import { ViewerDataService } from '../../src/app/intents/services/viewer-data.service';
import { PreConstructionBannerComponent } from '../../src/app/pre-construction/pre-construction-banner/pre-construction-banner.component';
import * as modelsModule from '../../src/app/pre-construction/models/pre-construction.models';
import { PreConstructionRemindersService } from '../../src/app/pre-construction/services/pre-construction-reminders.service';

// Los módulos son TypeScript sin declaraciones para el runner BDD: se tipan aquí.
interface DesignArtifactShape {
  path: string;
  kind: string;
  exists: boolean;
  content: string | null;
}

interface DesignArtifactsShape {
  intent: string;
  database: DesignArtifactShape;
  uiMockups: DesignArtifactShape;
}

interface ReminderConfigShape {
  scope: string;
  database: {
    enabled: boolean;
    mode: string;
    artifact: string;
    format: string;
    status: string;
  };
  uiMockups: {
    enabled: boolean;
    mode: string;
    tool: string;
    artifact: string;
    externalUrl: string;
    status: string;
  };
}

interface ApplicabilityShape {
  intent: string;
  database: string;
  uiMockups: string;
}

const reminders = remindersModule as unknown as {
  defaultConfiguration: () => ReminderConfigShape;
  normalizeConfiguration: (raw: unknown) => ReminderConfigShape;
  buildPrompts: (config: ReminderConfigShape) => { database: string; uiMockups: string };
  computeApplicability: (
    config: ReminderConfigShape,
    intent: string,
    artifacts: DesignArtifactsShape,
  ) => ApplicabilityShape;
  applyArtifactTransitions: (
    config: ReminderConfigShape,
    artifacts: DesignArtifactsShape,
  ) => { configuration: ReminderConfigShape; changed: boolean };
  applyApproval: (config: ReminderConfigShape, key: string) => { configuration: ReminderConfigShape; outcome: string };
  markContinuation: (
    config: ReminderConfigShape,
    applicability: ApplicabilityShape,
  ) => { configuration: ReminderConfigShape; changed: boolean };
  disableReminderInConfiguration: (
    config: ReminderConfigShape,
    key: string,
  ) => { configuration: ReminderConfigShape; changed: boolean };
};

const models = modelsModule as unknown as {
  PRE_CONSTRUCTION_LABELS: {
    optionalSuggested: string;
    copyPrompt: string;
    continueToConstruction: string;
    disableReminder: string;
  };
  DISABLE_CONFIRMATION_MESSAGE: string;
  promptFor: (prompts: { database: string; uiMockups: string }, key: string) => string;
  activeReminderKeys: (config: ReminderConfigShape, applicability: ApplicabilityShape) => string[];
  isBannerVisible: (
    config: ReminderConfigShape,
    applicability: ApplicabilityShape,
    inConstruction?: boolean,
  ) => boolean;
};

interface ScenarioState {
  config?: ReminderConfigShape;
  artifacts?: DesignArtifactsShape;
  applicability?: ApplicabilityShape;
  prompts?: { database: string; uiMockups: string };
  copiedPrompt?: string;
  confirmation?: string;
  intent?: string;
  phase?: string;
  approvalOutcome?: string;
}

const DATABASE_PROMPT =
  '(Opcional) Antes de escribir código o migraciones en Construction, genera el diseño lógico de la base de datos en ' +
  'database-schema.md con un diagrama mermaid erDiagram y el diccionario de datos (tablas, columnas, PK/FK y relaciones).';

const UI_MOCKUPS_EXCALIDRAW_PROMPT =
  '(Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ' +
  'ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en Excalidraw.';

interface BannerApi {
  readonly labels: {
    optionalSuggested: string;
    copyPrompt: string;
    continueToConstruction: string;
    disableReminder: string;
  };
  readonly disableConfirmationMessage: string;
  readonly visible: () => boolean;
  readonly reminders: () => string[];
  readonly confirmingDisable: () => string | null;
  readonly copyConfirmation: () => string | null;
  readonly error: () => unknown;
  readonly copy: (key: string) => void;
  readonly requestDisable: (key: string) => void;
  readonly confirmDisable: () => void;
  readonly cancelDisable: () => void;
  readonly continueToConstruction: () => void;
  readonly retry: () => void;
}

interface FlowRequest {
  readonly method: string;
  readonly url: string;
  readonly body: unknown;
  readonly intent: string;
  readonly headers: Record<string, string>;
}

interface FlowState {
  intent: string;
  phase: 'inception' | 'construction';
  persisted: ReminderConfigShape;
  readonly artifactsByIntent: Map<string, DesignArtifactsShape>;
  readonly requests: FlowRequest[];
  readonly fetchStreams: BddFetchStream[];
  readonly copiedTexts: string[];
  readonly viewerEvents: Subject<ViewerEvent>;
  failNextReminders: boolean;
  service: PreConstructionRemindersService;
  banner: BannerApi;
}

interface FakeHttpOptions {
  readonly params?: Record<string, string>;
  readonly headers?: Record<string, string>;
}

class BddEventSource {
  static instances: BddEventSource[] = [];

  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent<string>) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  closed = false;
  readonly url: string;

  constructor(url: string) {
    this.url = url;
    BddEventSource.instances.push(this);
  }

  close(): void {
    this.closed = true;
  }
}

class BddFetchStream {
  static instances: BddFetchStream[] = [];

  readonly url: string;
  readonly init: RequestInit;
  private controller!: ReadableStreamDefaultController<Uint8Array>;

  constructor(url: string, init: RequestInit) {
    this.url = url;
    this.init = init;
    BddFetchStream.instances.push(this);
    const body = new ReadableStream<Uint8Array>({ start: (controller) => (this.controller = controller) });
    this.response = new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  }

  readonly response: Response;

  emit(event: string, payload: Record<string, unknown>, id = 'bdd-event-1'): void {
    const data = { event, ...payload };
    this.controller.enqueue(new TextEncoder().encode(`id: ${id}\ndata: ${JSON.stringify(data)}\n\n`));
  }
}

let state: ScenarioState = {};
let flow: FlowState | undefined;
let originalEventSource: unknown;
let originalFetch: typeof fetch;
let originalClipboardDescriptor: PropertyDescriptor | undefined;

function cleanupFlow(): void {
  if (!flow) return;
  try {
    flow.service.ngOnDestroy();
  } catch {
    /* el servicio ya estaba destruido */
  }
  try {
    flow.viewerEvents.complete();
  } catch {
    /* subject ya completado */
  }
}

function requireFlow(): FlowState {
  assert.ok(flow, 'No hay un flujo real del banner preparado en el escenario');
  return flow;
}

function asPhase(value: string): 'inception' | 'construction' {
  if (value !== 'inception' && value !== 'construction') assert.fail(`Fase desconocida: ${value}`);
  return value;
}

function rawDetailFor(slug: string, phase: 'inception' | 'construction') {
  const construction = phase === 'construction';
  return {
    dirName: slug,
    slug,
    current: construction ? 'code-generation' : 'requirements-analysis',
    phaseProgress: {
      inception: construction ? 'Verified' : 'Active',
      construction: construction ? 'Active' : 'Pending',
    },
    stages: {
      inception: [{ name: 'requirements-analysis', status: construction ? 'completed' : 'running' }],
      construction: [{ name: 'code-generation', status: construction ? 'running' : 'pending' }],
    },
    live: { stage: construction ? 'code-generation' : 'requirements-analysis', phase },
  };
}

function configWith(options: {
  tool?: string;
  databaseStatus?: string;
  uiMockupsStatus?: string;
}): ReminderConfigShape {
  const config = defaultConfig();
  if (options.tool) config.uiMockups.tool = options.tool;
  if (options.databaseStatus) config.database.status = options.databaseStatus;
  if (options.uiMockupsStatus) config.uiMockups.status = options.uiMockupsStatus;
  return config;
}

function createFlow(options: {
  intent: string;
  phase: 'inception' | 'construction';
  config?: ReminderConfigShape;
  artifacts?: Map<string, DesignArtifactsShape>;
}): void {
  const viewerEvents = new Subject<ViewerEvent>();
  const persistence: ReminderConfigShape = options.config ?? defaultConfig();
  const current: FlowState = {
    intent: options.intent,
    phase: options.phase,
    persisted: persistence,
    artifactsByIntent: options.artifacts ?? new Map([[options.intent, emptyArtifacts(options.intent)]]),
    requests: [],
    fetchStreams: [],
    copiedTexts: [],
    viewerEvents,
    failNextReminders: false,
    service: undefined as unknown as PreConstructionRemindersService,
    banner: undefined as unknown as BannerApi,
  };

  const artifactsFor = (slug: string): DesignArtifactsShape => {
    let artifacts = current.artifactsByIntent.get(slug);
    if (!artifacts) {
      artifacts = emptyArtifacts(slug);
      current.artifactsByIntent.set(slug, artifacts);
    }
    return artifacts;
  };

  const stateFor = (slug: string) => {
    const artifacts = artifactsFor(slug);
    const transitioned = reminders.applyArtifactTransitions(current.persisted, artifacts);
    if (transitioned.changed) current.persisted = transitioned.configuration;
    return {
      intent: slug,
      configuration: current.persisted,
      applicability: reminders.computeApplicability(current.persisted, slug, artifacts),
      prompts: reminders.buildPrompts(current.persisted),
    };
  };

  const record = (method: string, url: string, body: unknown, rawOptions?: FakeHttpOptions): void => {
    current.requests.push({
      method,
      url,
      body: body ?? null,
      intent: String(rawOptions?.params?.intent ?? ''),
      headers: { ...(rawOptions?.headers ?? {}) },
    });
  };

  const fakeHttp = {
    get(url: string, rawOptions?: FakeHttpOptions): Observable<unknown> {
      record('GET', url, null, rawOptions);
      if (url === '/api/overview') return of({ token: 'token-bdd' });
      if (url === '/api/pre-construction/reminders') {
        if (current.failNextReminders) {
          current.failNextReminders = false;
          const problem = {
            type: '/problems/internal-error',
            title: 'Error interno',
            status: 500,
            detail: 'Fallo simulado del almacén.',
            instance: '/api/pre-construction/reminders',
          };
          return throwError(
            () => new HttpErrorResponse({ status: 500, statusText: 'Internal Server Error', error: problem }),
          );
        }
        return of(stateFor(String(rawOptions?.params?.intent ?? current.intent)));
      }
      if (url === '/api/pre-construction/artifacts') {
        return of(artifactsFor(String(rawOptions?.params?.intent ?? current.intent)));
      }
      return throwError(() => new Error(`GET no simulado: ${url}`));
    },
    post(url: string, body: unknown, rawOptions?: FakeHttpOptions): Observable<unknown> {
      record('POST', url, body, rawOptions);
      const bodyIntent =
        body && typeof body === 'object' && typeof (body as { intent?: unknown }).intent === 'string'
          ? String((body as { intent: string }).intent)
          : '';
      const slug = bodyIntent || String(rawOptions?.params?.intent ?? current.intent);
      if (url === '/api/pre-construction/reminders/continue') {
        const applicability = reminders.computeApplicability(current.persisted, slug, artifactsFor(slug));
        current.persisted = reminders.markContinuation(current.persisted, applicability).configuration;
        return of(stateFor(slug));
      }
      const disableMatch = url.match(/^\/api\/pre-construction\/reminders\/([^/]+)\/disable$/);
      if (disableMatch) {
        const key = decodeURIComponent(disableMatch[1]);
        current.persisted = reminders.disableReminderInConfiguration(current.persisted, key).configuration;
        return of(stateFor(slug));
      }
      const approveMatch = url.match(/^\/api\/pre-construction\/reminders\/([^/]+)\/approve$/);
      if (approveMatch) {
        const key = decodeURIComponent(approveMatch[1]);
        const result = reminders.applyApproval(current.persisted, key);
        if (result.outcome === 'conflict') {
          const problem = {
            type: '/problems/conflict',
            title: 'Conflicto',
            status: 409,
            detail: 'El recordatorio no está en estado drafted o approved.',
            instance: url,
          };
          return throwError(() => new HttpErrorResponse({ status: 409, statusText: 'Conflict', error: problem }));
        }
        current.persisted = result.configuration;
        return of(stateFor(slug));
      }
      return throwError(() => new Error(`POST no simulado: ${url}`));
    },
  };

  const fakeViewer = {
    getIntentState: (slug: string) => of(adaptIntentDetail(rawDetailFor(slug, current.phase))),
    subscribeEvents: () => current.viewerEvents.asObservable(),
  };

  const injector = Injector.create({
    providers: [
      { provide: HttpClient, useValue: fakeHttp },
      { provide: ViewerDataService, useValue: fakeViewer },
    ],
  });
  current.service = runInInjectionContext(injector, () => new PreConstructionRemindersService());
  const bannerInjector = Injector.create({
    providers: [{ provide: PreConstructionRemindersService, useValue: current.service }],
  });
  current.banner = runInInjectionContext(
    bannerInjector,
    () => new PreConstructionBannerComponent(),
  ) as unknown as BannerApi;
  flow = current;
}

async function settle(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 5));
}

Before({ tags: '@pre-construction' }, function () {
  state = {};
  cleanupFlow();
  flow = undefined;
  originalEventSource = (globalThis as { EventSource?: unknown }).EventSource;
  (globalThis as { EventSource?: unknown }).EventSource = BddEventSource;
  BddEventSource.instances = [];
  originalFetch = globalThis.fetch;
  BddFetchStream.instances = [];
  globalThis.fetch = ((input: RequestInfo | URL, init: RequestInit = {}) => {
    const stream = new BddFetchStream(String(input), init);
    flow?.fetchStreams.push(stream);
    return Promise.resolve(stream.response);
  }) as typeof fetch;
  originalClipboardDescriptor = Object.getOwnPropertyDescriptor(globalThis.navigator, 'clipboard');
  Object.defineProperty(globalThis.navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        if (flow) flow.copiedTexts.push(text);
      },
    },
  });
});

After({ tags: '@pre-construction' }, function () {
  cleanupFlow();
  flow = undefined;
  if (originalEventSource === undefined) delete (globalThis as { EventSource?: unknown }).EventSource;
  else (globalThis as { EventSource?: unknown }).EventSource = originalEventSource;
  globalThis.fetch = originalFetch;
  if (originalClipboardDescriptor) {
    Object.defineProperty(globalThis.navigator, 'clipboard', originalClipboardDescriptor);
  } else {
    delete (globalThis.navigator as { clipboard?: unknown }).clipboard;
  }
});

function emptyArtifacts(intent = '261217-demo'): DesignArtifactsShape {
  return {
    intent,
    database: {
      path: 'inception/pre-construction/database-schema.md',
      kind: 'database-schema',
      exists: false,
      content: null,
    },
    uiMockups: {
      path: 'inception/pre-construction/ui-mockups.md',
      kind: 'ui-mockups',
      exists: false,
      content: null,
    },
  };
}

function defaultConfig(): ReminderConfigShape {
  return reminders.defaultConfiguration();
}

function markArtifact(fileName: string, exists: boolean): void {
  assert.ok(state.artifacts, 'No hay artefactos preparados en el escenario');
  if (fileName === 'database-schema.md') state.artifacts.database.exists = exists;
  else if (fileName === 'ui-mockups.md') state.artifacts.uiMockups.exists = exists;
  else assert.fail(`Artefacto desconocido: ${fileName}`);
}

function applyTransitions(): void {
  assert.ok(state.config, 'No hay configuración en el escenario');
  assert.ok(state.artifacts, 'No hay artefactos en el escenario');
  const result = reminders.applyArtifactTransitions(state.config, state.artifacts);
  state.config = result.configuration;
}

function recomputeApplicability(intent = state.intent ?? '261217-demo'): ApplicabilityShape {
  assert.ok(state.config, 'No hay configuración en el escenario');
  assert.ok(state.artifacts, 'No hay artefactos en el escenario');
  state.intent = intent;
  state.applicability = reminders.computeApplicability(state.config, intent, state.artifacts);
  return state.applicability;
}

Given('el dominio de recordatorios de Pre-Construction', function () {
  state = {};
});

When('normalizo una configuración ausente', function () {
  state.config = reminders.normalizeConfiguration(null);
});

Then('la configuración tiene scope {string}', function (expected: string) {
  assert.equal(state.config?.scope, expected);
});

Then(
  'database está habilitado con estado {string}, artefacto {string} y formato {string}',
  function (status: string, artifact: string, format: string) {
    assert.equal(state.config?.database.enabled, true);
    assert.equal(state.config?.database.status, status);
    assert.equal(state.config?.database.artifact, artifact);
    assert.equal(state.config?.database.format, format);
  },
);

Then(
  'uiMockups está habilitado con estado {string}, artefacto {string}, herramienta {string} y externalUrl vacío',
  function (status: string, artifact: string, tool: string) {
    assert.equal(state.config?.uiMockups.enabled, true);
    assert.equal(state.config?.uiMockups.status, status);
    assert.equal(state.config?.uiMockups.artifact, artifact);
    assert.equal(state.config?.uiMockups.tool, tool);
    assert.equal(state.config?.uiMockups.externalUrl, '');
  },
);

When(
  'normalizo una configuración con el campo database.format inválido y uiMockups.tool {string}',
  function (tool: string) {
    state.config = reminders.normalizeConfiguration({
      database: { enabled: false, format: 'no-permitido' },
      uiMockups: { tool },
    });
  },
);

Then(
  'database conserva su formato por defecto {string} y su enabled {string} válido',
  function (format: string, enabled: string) {
    assert.equal(state.config?.database.format, format);
    assert.equal(String(state.config?.database.enabled), enabled);
  },
);

Then('uiMockups conserva la herramienta válida {string}', function (tool: string) {
  assert.equal(state.config?.uiMockups.tool, tool);
});

Given('un intent en estado {string}', function (phase: string) {
  state.phase = phase;
});

Given('una configuración por defecto sin artefactos', function () {
  state.config = defaultConfig();
  state.artifacts = emptyArtifacts();
  state.intent = '261217-demo';
});

When('evalúo la transición a Construction', function () {
  recomputeApplicability();
});

Then('el banner está visible con la etiqueta {string}', function (label: string) {
  assert.equal(models.PRE_CONSTRUCTION_LABELS.optionalSuggested, label);
  assert.equal(
    models.isBannerVisible(state.config as ReminderConfigShape, state.applicability as ApplicabilityShape, true),
    true,
  );
});

Then(
  'el banner ofrece las acciones {string}, {string} y {string}',
  function (copyAction: string, continueAction: string, disableAction: string) {
    assert.equal(models.PRE_CONSTRUCTION_LABELS.copyPrompt, copyAction);
    assert.equal(models.PRE_CONSTRUCTION_LABELS.continueToConstruction, continueAction);
    assert.equal(models.PRE_CONSTRUCTION_LABELS.disableReminder, disableAction);
  },
);

Then('el banner agrupa los recordatorios {string} y {string}', function (first: string, second: string) {
  assert.deepEqual(
    models.activeReminderKeys(state.config as ReminderConfigShape, state.applicability as ApplicabilityShape),
    [first, second],
  );
});

When('copio el prompt del recordatorio {string}', function (key: string) {
  state.prompts = reminders.buildPrompts(state.config as ReminderConfigShape);
  state.copiedPrompt = models.promptFor(state.prompts, key);
});

Then('el prompt copiado es el prompt exacto de database', function () {
  assert.equal(state.copiedPrompt, DATABASE_PROMPT);
});

Then('el recordatorio {string} conserva status {string}', function (key: string, expected: string) {
  const config = state.config as unknown as Record<string, { status: string }>;
  assert.equal(config[key].status, expected);
});

Given('los recordatorios aplicables al intent {string}', function (intent: string) {
  recomputeApplicability(intent);
});

When('pulso {string}', function (action: string) {
  assert.equal(action, models.PRE_CONSTRUCTION_LABELS.continueToConstruction);
  const result = reminders.markContinuation(
    state.config as ReminderConfigShape,
    state.applicability as ApplicabilityShape,
  );
  state.config = result.configuration;
});

Then('el recordatorio {string} queda con status {string}', function (key: string, expected: string) {
  const config = state.config as unknown as Record<string, { status: string }>;
  assert.equal(config[key].status, expected);
});

Then('el banner deja de estar visible', function () {
  const applicability = recomputeApplicability();
  assert.equal(models.isBannerVisible(state.config as ReminderConfigShape, applicability, true), false);
});

When('pulso {string} para {string} y confirmo', function (action: string, key: string) {
  assert.equal(action, models.PRE_CONSTRUCTION_LABELS.disableReminder);
  state.confirmation = models.DISABLE_CONFIRMATION_MESSAGE;
  const result = reminders.disableReminderInConfiguration(state.config as ReminderConfigShape, key);
  state.config = result.configuration;
});

Then('la confirmación indica que desactiva los recordatorios para todo el proyecto', function () {
  assert.match(String(state.confirmation ?? ''), /desactiv/i);
  assert.match(String(state.confirmation ?? ''), /todo el proyecto/i);
});

Then(
  'el recordatorio {string} queda con enabled false y conserva status {string}',
  function (key: string, expected: string) {
    const config = state.config as unknown as Record<string, { enabled: boolean; status: string }>;
    assert.equal(config[key].enabled, false);
    assert.equal(config[key].status, expected);
  },
);

Then('el recordatorio {string} sigue aplicable en el banner', function (key: string) {
  const applicability = recomputeApplicability();
  assert.equal(applicability[key as keyof ApplicabilityShape], 'applies');
  assert.ok(models.activeReminderKeys(state.config as ReminderConfigShape, applicability).includes(key));
});

When('aparece el artefacto {string} del intent seleccionado', function (fileName: string) {
  markArtifact(fileName, true);
  applyTransitions();
});

Then('el recordatorio {string} pasa a status {string}', function (key: string, expected: string) {
  const config = state.config as unknown as Record<string, { status: string }>;
  assert.equal(config[key].status, expected);
});

When('apruebo el recordatorio {string}', function (key: string) {
  const result = reminders.applyApproval(state.config as ReminderConfigShape, key);
  state.config = result.configuration;
  state.approvalOutcome = result.outcome;
});

When('desaparece el artefacto {string} del intent seleccionado', function (fileName: string) {
  markArtifact(fileName, false);
  applyTransitions();
});

Then('el recordatorio {string} permanece en status {string}', function (key: string, expected: string) {
  const config = state.config as unknown as Record<string, { status: string }>;
  assert.equal(config[key].status, expected);
});

Given('una configuración por defecto con artefacto {string} presente', function (fileName: string) {
  state.config = defaultConfig();
  state.artifacts = emptyArtifacts();
  state.intent = '261217-demo';
  markArtifact(fileName, true);
});

When('evalúo la transición de artefactos del intent seleccionado', function () {
  applyTransitions();
});

Then('el recordatorio {string} vuelve a status {string}', function (key: string, expected: string) {
  const config = state.config as unknown as Record<string, { status: string }>;
  assert.equal(config[key].status, expected);
});

Given(
  'una configuración con database {string} sin artefacto y uiMockups {string}',
  function (databaseStatus: string, uiMockupsStatus: string) {
    state.config = defaultConfig();
    state.config.database.status = databaseStatus;
    state.config.uiMockups.status = uiMockupsStatus;
    state.artifacts = emptyArtifacts();
    state.intent = '261217-demo';
  },
);

When('calculo la aplicabilidad para el intent {string}', function (intent: string) {
  recomputeApplicability(intent);
});

Then('database no aplica y uiMockups no aplica', function () {
  assert.equal(state.applicability?.database, 'not-applicable');
  assert.equal(state.applicability?.uiMockups, 'not-applicable');
});

When('habilito un recordatorio {string} sin artefacto', function (status: string) {
  const config = state.config as ReminderConfigShape;
  config.database.enabled = true;
  config.database.status = status;
});

Then('el recordatorio {string} sin artefacto sí aplica', function (key: string) {
  const applicability = recomputeApplicability();
  assert.equal(applicability[key as keyof ApplicabilityShape], 'applies');
});

When('el intent está en estado {string}', function (phase: string) {
  state.phase = phase;
});

When('el intent cambia a estado {string}', function (phase: string) {
  state.phase = phase;
});

Then('el banner no está visible', function () {
  const applicability = recomputeApplicability();
  assert.equal(
    models.isBannerVisible(state.config as ReminderConfigShape, applicability, state.phase === 'construction'),
    false,
  );
});

Then('el banner está visible', function () {
  const applicability = recomputeApplicability();
  assert.equal(
    models.isBannerVisible(state.config as ReminderConfigShape, applicability, state.phase === 'construction'),
    true,
  );
});

When('todos los recordatorios quedan {string}', function (status: string) {
  const config = state.config as ReminderConfigShape;
  config.database.status = status;
  config.uiMockups.status = status;
});

Given(
  'el flujo real del banner para el intent {string} en estado {string} con la configuración por defecto',
  function (intent: string, phase: string) {
    createFlow({
      intent,
      phase: asPhase(phase),
      config: defaultConfig(),
      artifacts: new Map([[intent, emptyArtifacts(intent)]]),
    });
  },
);

Given(
  'el flujo real del banner para el intent {string} en estado {string} con la herramienta de mockups {string}',
  function (intent: string, phase: string, tool: string) {
    createFlow({
      intent,
      phase: asPhase(phase),
      config: configWith({ tool }),
      artifacts: new Map([[intent, emptyArtifacts(intent)]]),
    });
  },
);

Given(
  'el flujo real del banner para el intent {string} en estado {string} con todos los recordatorios {string}',
  function (intent: string, phase: string, status: string) {
    createFlow({
      intent,
      phase: asPhase(phase),
      config: configWith({ databaseStatus: status, uiMockupsStatus: status }),
      artifacts: new Map([[intent, emptyArtifacts(intent)]]),
    });
  },
);

Given(
  'el flujo real del banner con database {string} y uiMockups {string}, artefacto de database presente en {string} y ausente en {string}, ambos intents en estado {string}',
  function (
    databaseStatus: string,
    uiMockupsStatus: string,
    presentIntent: string,
    absentIntent: string,
    phase: string,
  ) {
    const presentArtifacts = emptyArtifacts(presentIntent);
    presentArtifacts.database.exists = true;
    presentArtifacts.database.content = '# ERD';
    createFlow({
      intent: presentIntent,
      phase: asPhase(phase),
      config: configWith({ databaseStatus, uiMockupsStatus }),
      artifacts: new Map([
        [presentIntent, presentArtifacts],
        [absentIntent, emptyArtifacts(absentIntent)],
      ]),
    });
  },
);

When('cargo el intent seleccionado en el servicio de recordatorios', function () {
  const current = requireFlow();
  current.service.load(current.intent);
});

When('recargo el intent seleccionado en el servicio de recordatorios', function () {
  const current = requireFlow();
  current.service.load(current.intent);
});

When('cargo el intent seleccionado {string} en el servicio de recordatorios', function (intent: string) {
  const current = requireFlow();
  current.intent = intent;
  current.service.load(intent);
});

When('el estado del visor anuncia un cambio y el intent pasa a estado {string}', function (phase: string) {
  const current = requireFlow();
  current.phase = asPhase(phase);
  current.viewerEvents.next({ type: 'change' });
});

Then('C2 usa fetch con el token del visor para el intent {string}', async function (intent: string) {
  await settle();
  const current = requireFlow();
  const request = current.fetchStreams.find((candidate) => candidate.url.includes('/api/pre-construction/events'));
  assert.ok(request, 'No se abrió el stream C2 con fetch');
  assert.ok(request.url.includes(`intent=${encodeURIComponent(intent)}`));
  assert.equal(request.init.credentials, 'same-origin');
  assert.equal(new Headers(request.init.headers).get('x-viewer-token'), 'token-bdd');
});

When('C2 recibe un snapshot con ambos recordatorios {string}', async function (status: string) {
  const current = requireFlow();
  const stream = current.fetchStreams.find((candidate) => candidate.url.includes('/api/pre-construction/events'));
  assert.ok(stream, 'No existe la conexión fetch de C2');
  const configuration = {
    ...current.persisted,
    database: { ...current.persisted.database, status },
    uiMockups: { ...current.persisted.uiMockups, status },
  };
  stream.emit('reminders', {
    intent: current.intent,
    configuration,
    applicability: { database: 'not-applicable', uiMockups: 'not-applicable' },
    prompts: reminders.buildPrompts(configuration),
  });
  await settle();
});

When('pulso en el banner real {string} para {string}', async function (action: string, key: string) {
  const current = requireFlow();
  if (action === models.PRE_CONSTRUCTION_LABELS.copyPrompt) {
    current.banner.copy(key);
    await settle();
    return;
  }
  assert.equal(action, models.PRE_CONSTRUCTION_LABELS.disableReminder);
  current.banner.requestDisable(key);
  await settle();
});

When('pulso en el banner real {string}', async function (action: string) {
  assert.equal(action, models.PRE_CONSTRUCTION_LABELS.continueToConstruction);
  requireFlow().banner.continueToConstruction();
  await settle();
});

When('confirmo la desactivación en el banner real', async function () {
  requireFlow().banner.confirmDisable();
  await settle();
});

When('cancelo la desactivación en el banner real', function () {
  requireFlow().banner.cancelDisable();
});

When('pulso "Reintentar" en el banner real', function () {
  requireFlow().banner.retry();
});

When('la siguiente lectura de recordatorios falla con un problema RFC 9457 {string}', function (status: string) {
  assert.equal(status, '500');
  requireFlow().failNextReminders = true;
});

Then('el servicio mantiene el banner visible con la etiqueta {string}', function (label: string) {
  const current = requireFlow();
  assert.equal(current.service.bannerVisible(), true);
  assert.equal(current.banner.visible(), true);
  assert.equal(current.banner.labels.optionalSuggested, label);
});

Then('el servicio mantiene el banner visible', function () {
  const current = requireFlow();
  assert.equal(current.service.bannerVisible(), true);
  assert.equal(current.banner.visible(), true);
});

Then('el servicio mantiene el banner oculto', function () {
  const current = requireFlow();
  assert.equal(current.service.bannerVisible(), false);
  assert.equal(current.banner.visible(), false);
});

Then('el banner real agrupa los recordatorios {string} y {string}', function (first: string, second: string) {
  assert.deepEqual(requireFlow().banner.reminders(), [first, second]);
});

Then('el banner real no agrupa ningún recordatorio', function () {
  assert.deepEqual(requireFlow().banner.reminders(), []);
});

Then(
  'el banner real ofrece las acciones {string}, {string} y {string}',
  function (copyAction: string, continueAction: string, disableAction: string) {
    const labels = requireFlow().banner.labels;
    assert.equal(labels.copyPrompt, copyAction);
    assert.equal(labels.continueToConstruction, continueAction);
    assert.equal(labels.disableReminder, disableAction);
  },
);

Then('el portapapeles contiene el prompt exacto de {string}', function (key: string) {
  assert.equal(key, 'database');
  assert.ok(requireFlow().copiedTexts.includes(DATABASE_PROMPT));
});

Then('el portapapeles contiene el prompt exacto de uiMockups con la herramienta {string}', function (tool: string) {
  assert.equal(tool, 'excalidraw');
  assert.ok(requireFlow().copiedTexts.includes(UI_MOCKUPS_EXCALIDRAW_PROMPT));
});

Then('el servicio mantiene el recordatorio {string} con status {string}', function (key: string, expected: string) {
  const current = requireFlow();
  const config = current.service.configuration() as unknown as Record<string, { status: string }>;
  assert.equal(config[key].status, expected);
});

Then('el servicio conserva el recordatorio {string} con status {string}', function (key: string, expected: string) {
  const current = requireFlow();
  const config = current.service.configuration() as unknown as Record<string, { status: string }>;
  assert.equal(config[key].status, expected);
});

Then('el banner real muestra la confirmación de copiado de {string}', function (key: string) {
  assert.equal(requireFlow().banner.copyConfirmation(), key);
});

Then('el prompt de uiMockups del servicio es exactamente {string}', function (expected: string) {
  assert.equal(requireFlow().service.prompts().uiMockups, expected);
});

Then('la acción {string} se envió a la API con el intent {string}', function (action: string, intent: string) {
  assert.equal(action, 'continuar');
  const current = requireFlow();
  const request = current.requests.find(
    (candidate) => candidate.method === 'POST' && candidate.url === '/api/pre-construction/reminders/continue',
  );
  assert.ok(request, 'No se registró la acción de continuar');
  assert.deepEqual(request.body, { intent });
  assert.equal(request.headers['x-viewer-token'], 'token-bdd');
});

Then('el servicio deja el recordatorio {string} con status {string}', function (key: string, expected: string) {
  const current = requireFlow();
  const config = current.service.configuration() as unknown as Record<string, { status: string }>;
  assert.equal(config[key].status, expected);
});

Then('el banner real pide confirmación para {string} sin llamar a la API', function (key: string) {
  const current = requireFlow();
  assert.equal(current.banner.confirmingDisable(), key);
  assert.equal(current.requests.filter((request) => request.method !== 'GET').length, 0);
});

Then('la confirmación del banner indica que desactiva los recordatorios para todo el proyecto', function () {
  const message = requireFlow().banner.disableConfirmationMessage;
  assert.match(message, /desactiv/i);
  assert.match(message, /todo el proyecto/i);
});

Then(
  'la acción {string} se envió a la API para {string} con el intent {string}',
  function (action: string, key: string, intent: string) {
    assert.equal(action, 'disable');
    const current = requireFlow();
    const request = current.requests.find(
      (candidate) => candidate.method === 'POST' && candidate.url === `/api/pre-construction/reminders/${key}/disable`,
    );
    assert.ok(request, 'No se registró la acción de desactivar');
    assert.equal(request.intent, intent);
    assert.deepEqual(request.body, { intent });
    assert.equal(request.headers['x-viewer-token'], 'token-bdd');
  },
);

Then(
  'el servicio mantiene el recordatorio {string} con enabled false y status {string}',
  function (key: string, expectedStatus: string) {
    const current = requireFlow();
    const config = current.service.configuration() as unknown as Record<string, { enabled: boolean; status: string }>;
    assert.equal(config[key].enabled, false);
    assert.equal(config[key].status, expectedStatus);
  },
);

Then(
  'el servicio mantiene el recordatorio {string} con enabled true y status {string}',
  function (key: string, expectedStatus: string) {
    const current = requireFlow();
    const config = current.service.configuration() as unknown as Record<string, { enabled: boolean; status: string }>;
    assert.equal(config[key].enabled, true);
    assert.equal(config[key].status, expectedStatus);
  },
);

Then('no se envió ninguna acción de escritura a la API', function () {
  const current = requireFlow();
  assert.equal(current.requests.filter((request) => request.method !== 'GET').length, 0);
});

Then('el servicio mantiene el intent seleccionado {string}', function (expected: string) {
  assert.equal(requireFlow().service.intent(), expected);
});

Then('la aplicabilidad del servicio para {string} es {string}', function (key: string, expected: string) {
  const applicability = requireFlow().service.applicability() as unknown as Record<string, string>;
  assert.equal(applicability[key], expected);
});

Then(
  'la configuración persistida conserva database {string} y uiMockups {string}',
  function (databaseStatus: string, uiMockupsStatus: string) {
    const current = requireFlow();
    assert.equal(current.persisted.database.status, databaseStatus);
    assert.equal(current.persisted.uiMockups.status, uiMockupsStatus);
    const configuration = current.service.configuration();
    assert.equal(configuration.database.status, databaseStatus);
    assert.equal(configuration.uiMockups.status, uiMockupsStatus);
    assert.equal(configuration.database.enabled, true);
    assert.equal(configuration.uiMockups.enabled, true);
  },
);

Then(
  'el servicio expone el error RFC 9457 con status {int} y detalle {string}',
  function (status: number, detail: string) {
    const problem = requireFlow().service.error() as { status?: number; detail?: string } | null;
    assert.ok(problem, 'El servicio no expone el error');
    assert.equal(problem.status, status);
    assert.equal(problem.detail, detail);
  },
);

Then('el banner real tiene el error no intrusivo visible', function () {
  const problem = requireFlow().banner.error() as { status?: number } | null;
  assert.ok(problem, 'El banner no muestra el error');
  assert.equal(problem.status, 500);
});

Then('el servicio limpia el error y mantiene el banner visible', function () {
  const current = requireFlow();
  assert.equal(current.service.error(), null);
  assert.equal(current.service.bannerVisible(), true);
  assert.equal(current.banner.visible(), true);
});
