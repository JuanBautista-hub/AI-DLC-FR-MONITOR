import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { defaultConfiguration, type Problem, type ReminderConfiguration } from '../models/pre-construction.models';
import { PreConstructionRemindersService } from './pre-construction-reminders.service';

class FakeEventSource {
  static instances: FakeEventSource[] = [];

  onmessage: ((event: MessageEvent<string>) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  closed = false;
  readonly url: string;

  constructor(url: string) {
    this.url = url;
    FakeEventSource.instances.push(this);
  }

  close(): void {
    this.closed = true;
  }

  emit(payload: unknown): void {
    this.onmessage?.({ data: JSON.stringify(payload) } as MessageEvent<string>);
  }

  triggerError(): void {
    this.onerror?.(new Event('error'));
  }
}

interface WindowWithEventSource {
  EventSource: unknown;
}

class FetchSseMock {
  static instances: FetchSseMock[] = [];
  readonly url: string;
  readonly init: RequestInit;
  private readonly reader = new ControlledSseReader();

  constructor(url: string, init: RequestInit) {
    this.url = url;
    this.init = init;
    FetchSseMock.instances.push(this);
  }

  response(): Response {
    this.init.signal?.addEventListener('abort', () => void this.reader.cancel(), { once: true });
    return {
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/event-stream' }),
      body: { getReader: () => this.reader },
    } as unknown as Response;
  }

  emit(event: string, payload: unknown, id?: string): void {
    this.enqueueText(this.formatEvent(event, payload, id));
  }

  emitFragmented(event: string, payload: unknown, id?: string): void {
    const encoded = new TextEncoder().encode(this.formatEvent(event, payload, id));
    const splitAt = Math.max(1, Math.floor(encoded.length / 2));
    this.reader.enqueue(encoded.slice(0, splitAt));
    this.reader.enqueue(encoded.slice(splitAt));
  }

  private formatEvent(event: string, payload: unknown, id?: string): string {
    const prefix = id ? `id: ${id}\n` : '';
    const data =
      payload && typeof payload === 'object' && !Array.isArray(payload)
        ? { event, ...(payload as Record<string, unknown>) }
        : { event, payload };
    return `${prefix}data: ${JSON.stringify(data)}\n\n`;
  }

  private enqueueText(text: string): void {
    this.reader.enqueue(new TextEncoder().encode(text));
  }

  fail(): void {
    this.reader.fail(new Error('stream failure'));
  }
}

class ControlledSseReader {
  private readonly chunks: Uint8Array[] = [];
  private pendingRead: {
    resolve: (result: ReadableStreamReadResult<Uint8Array>) => void;
    reject: (error: Error) => void;
  } | null = null;
  private closed = false;

  read(): Promise<ReadableStreamReadResult<Uint8Array>> {
    const chunk = this.chunks.shift();
    if (chunk) return Promise.resolve({ done: false, value: chunk });
    if (this.closed) return Promise.resolve({ done: true, value: undefined });
    return new Promise((resolve, reject) => {
      this.pendingRead = { resolve, reject };
    });
  }

  enqueue(chunk: Uint8Array): void {
    if (this.closed) return;
    if (this.pendingRead) {
      const pending = this.pendingRead;
      this.pendingRead = null;
      pending.resolve({ done: false, value: chunk });
      return;
    }
    this.chunks.push(chunk);
  }

  fail(error: Error): void {
    if (this.pendingRead) {
      const pending = this.pendingRead;
      this.pendingRead = null;
      pending.reject(error);
      return;
    }
    this.closed = true;
  }

  async cancel(): Promise<void> {
    this.closed = true;
    this.chunks.length = 0;
    if (this.pendingRead) {
      const pending = this.pendingRead;
      this.pendingRead = null;
      pending.resolve({ done: true, value: undefined });
    }
  }
}

type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

const INTENT = '261217-demo';

function rawDetail(phase: 'inception' | 'construction') {
  return {
    dirName: INTENT,
    slug: 'demo',
    current: phase === 'construction' ? 'code-generation' : 'requirements-analysis',
    phaseProgress: {
      inception: phase === 'inception' ? 'Active' : 'Verified',
      construction: phase === 'construction' ? 'Active' : 'Pending',
    },
    stages: {
      inception: [{ name: 'requirements-analysis', status: phase === 'inception' ? 'running' : 'completed' }],
      construction: [{ name: 'code-generation', status: phase === 'construction' ? 'running' : 'pending' }],
    },
    live: { stage: phase === 'construction' ? 'code-generation' : 'requirements-analysis', phase },
  };
}

function rawArtifacts(database = false, uiMockups = false, intent = INTENT) {
  return {
    intent,
    database: {
      path: 'inception/pre-construction/database-schema.md',
      kind: 'database-schema',
      exists: database,
      content: database ? '# ERD' : null,
    },
    uiMockups: {
      path: 'inception/pre-construction/ui-mockups.md',
      kind: 'ui-mockups',
      exists: uiMockups,
      content: uiMockups ? '# Mockups' : null,
    },
  };
}

function rawState(
  overrides: {
    intent?: string;
    database?: Partial<ReminderConfiguration['database']>;
    uiMockups?: Partial<ReminderConfiguration['uiMockups']>;
    applicability?: { database?: string; uiMockups?: string };
  } = {},
) {
  const base = defaultConfiguration();
  return {
    intent: overrides.intent ?? INTENT,
    configuration: {
      scope: 'project',
      database: { ...base.database, ...(overrides.database ?? {}) },
      uiMockups: { ...base.uiMockups, ...(overrides.uiMockups ?? {}) },
    },
    applicability: {
      database: 'applies',
      uiMockups: 'applies',
      ...(overrides.applicability ?? {}),
    },
    prompts: { database: 'Prompt DB', uiMockups: 'Prompt UI' },
  };
}

async function flushAsyncOperations(): Promise<void> {
  for (let index = 0; index < 6; index += 1) await Promise.resolve();
}

describe('PreConstructionRemindersService', () => {
  let service: PreConstructionRemindersService;
  let http: HttpTestingController;
  let originalEventSource: unknown;
  let originalFetch: FetchLike;
  let originalClipboard: PropertyDescriptor | undefined;

  beforeEach(() => {
    originalEventSource = (window as unknown as WindowWithEventSource).EventSource;
    (window as unknown as WindowWithEventSource).EventSource = FakeEventSource;
    FakeEventSource.instances = [];
    originalFetch = globalThis.fetch;
    FetchSseMock.instances = [];
    globalThis.fetch = ((input: RequestInfo | URL, init: RequestInit = {}) => {
      const mock = new FetchSseMock(String(input), init);
      return Promise.resolve(mock.response());
    }) as FetchLike;
    originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PreConstructionRemindersService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    service.ngOnDestroy();
    http.verify();
    (window as unknown as WindowWithEventSource).EventSource = originalEventSource;
    globalThis.fetch = originalFetch;
    if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
    else {
      try {
        delete (navigator as unknown as { clipboard?: unknown }).clipboard;
      } catch {
        /* propiedad no configurable */
      }
    }
  });

  function flushIntentRequests(
    intent: string,
    options: {
      state?: Record<string, unknown>;
      artifacts?: Record<string, unknown>;
      phase?: 'inception' | 'construction';
    } = {},
  ): void {
    const intentRequest = http.expectOne(
      (candidate) => candidate.url === '/api/intent' && candidate.params.get('name') === intent,
    );
    intentRequest.flush(rawDetail(options.phase ?? 'construction'));

    const remindersRequest = http.expectOne(
      (candidate) => candidate.url === '/api/pre-construction/reminders' && candidate.params.get('intent') === intent,
    );
    expect(remindersRequest.request.headers.get('x-viewer-token')).toBe('viewer-token');
    remindersRequest.flush(options.state ?? rawState({ intent }));

    const artifactsRequest = http.expectOne(
      (candidate) => candidate.url === '/api/pre-construction/artifacts' && candidate.params.get('intent') === intent,
    );
    expect(artifactsRequest.request.headers.get('x-viewer-token')).toBe('viewer-token');
    artifactsRequest.flush(options.artifacts ?? rawArtifacts(false, false, intent));
  }

  function flushLoad(
    options: {
      state?: Record<string, unknown>;
      artifacts?: Record<string, unknown>;
      phase?: 'inception' | 'construction';
    } = {},
  ): void {
    const overview = http.expectOne('/api/overview');
    expect(overview.request.method).toBe('GET');
    overview.flush({ token: 'viewer-token' });
    flushIntentRequests(INTENT, options);
  }

  function preConstructionSources(): FetchSseMock[] {
    return FetchSseMock.instances;
  }

  function preConstructionSource(): FetchSseMock {
    const source = preConstructionSources()[0];
    expect(source).toBeDefined();
    return source;
  }

  it('load solicita reminders y artifacts con token, abre los dos SSE y evalúa el banner', async () => {
    service.load(INTENT);
    flushLoad({ phase: 'construction' });
    await flushAsyncOperations();

    expect(service.intent()).toBe(INTENT);
    expect(service.loading()).toBeFalse();
    expect(service.error()).toBeNull();
    expect(service.configuration().database.status).toBe('pending');
    expect(service.applicability().database).toBe('applies');
    expect(service.prompts().database).toBe('Prompt DB');
    expect(service.bannerVisible()).toBeTrue();
    expect(preConstructionSources()).toHaveSize(1);
    expect(preConstructionSource().init.credentials).toBe('same-origin');
    expect(new Headers(preConstructionSource().init.headers).get('x-viewer-token')).toBe('viewer-token');
    expect(preConstructionSource().url).toBe(`/api/pre-construction/events?intent=${INTENT}`);
    expect(FakeEventSource.instances.some((instance) => instance.url === '/api/events')).toBeTrue();
  });

  it('detecta el cambio a Construction con el SSE existente del visor', () => {
    service.load(INTENT);
    flushLoad({ phase: 'inception' });
    expect(service.bannerVisible()).toBeFalse();

    const viewerSource = FakeEventSource.instances.find((instance) => instance.url === '/api/events');
    expect(viewerSource).toBeDefined();
    viewerSource?.emit({ type: 'change' });

    const intentRequest = http.expectOne(
      (candidate) => candidate.url === '/api/intent' && candidate.params.get('name') === INTENT,
    );
    intentRequest.flush(rawDetail('construction'));
    expect(service.bannerVisible()).toBeTrue();
  });

  it('actualiza el estado con los eventos reminders y artifacts del SSE nuevo', async () => {
    service.load(INTENT);
    flushLoad({ phase: 'construction' });
    await flushAsyncOperations();
    const source = preConstructionSource();

    source.emit(
      'reminders',
      rawState({
        database: { status: 'skipped' },
        uiMockups: { status: 'skipped' },
        applicability: { database: 'not-applicable', uiMockups: 'not-applicable' },
      }),
    );
    await flushAsyncOperations();
    expect(service.configuration().database.status).toBe('skipped');
    expect(service.bannerVisible()).toBeFalse();

    source.emit('artifacts', { artifacts: rawArtifacts(true, true) });
    await flushAsyncOperations();
    expect(service.databaseArtifact().exists).toBeTrue();
    expect(service.uiMockupsArtifact().exists).toBeTrue();
    expect(service.uiMockupsArtifact().content).toBe('# Mockups');
  });

  it('propaga errores HTTP RFC 9457 conservando el último estado válido', () => {
    service.load(INTENT);
    const overview = http.expectOne('/api/overview');
    overview.flush({ token: 'viewer-token' });
    http.expectOne((candidate) => candidate.url === '/api/intent').flush(rawDetail('construction'));
    http.expectOne((candidate) => candidate.url === '/api/pre-construction/artifacts').flush(rawArtifacts());
    http
      .expectOne((candidate) => candidate.url === '/api/pre-construction/reminders')
      .flush(
        {
          type: '/problems/forbidden',
          title: 'Acceso denegado',
          status: 403,
          detail: 'Falta el token de sesión del visor o no es válido.',
          instance: '/api/pre-construction/reminders',
        },
        { status: 403, statusText: 'Forbidden', headers: { 'Content-Type': 'application/problem+json' } },
      );

    const problem = service.error() as Problem;
    expect(problem.type).toBe('/problems/forbidden');
    expect(problem.status).toBe(403);
    expect(problem.detail).toContain('token de sesión');
    expect(service.loading()).toBeFalse();
    expect(service.configuration().database.status).toBe('pending');
  });

  it('aplica timeout de 5 s y conserva el último estado válido', () => {
    jasmine.clock().install();
    try {
      service.load(INTENT);
      flushLoad({
        phase: 'construction',
        state: rawState({ uiMockups: { tool: 'figma' } }),
      });
      expect(service.configuration().uiMockups.tool).toBe('figma');
      const previous = service.configuration();

      service.load(INTENT);
      const intentRequest = http.expectOne(
        (candidate) => candidate.url === '/api/intent' && candidate.params.get('name') === INTENT,
      );
      intentRequest.flush(rawDetail('construction'));
      const remindersRequest = http.expectOne((candidate) => candidate.url === '/api/pre-construction/reminders');
      expect(remindersRequest.request.url).toBe('/api/pre-construction/reminders');
      http.expectOne((candidate) => candidate.url === '/api/pre-construction/artifacts').flush(rawArtifacts());

      jasmine.clock().tick(5000);

      const problem = service.error() as Problem;
      expect(problem).not.toBeNull();
      expect(problem.title).toContain('Tiempo de espera');
      expect(service.configuration()).toEqual(previous);
      expect(service.loading()).toBeFalse();
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('copyPrompt copia el prompt al portapapeles, confirma y mantiene pending', async () => {
    const writeText = jasmine.createSpy('writeText').and.resolveTo();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    service.load(INTENT);
    flushLoad({ phase: 'construction' });

    await service.copyPrompt('database');

    expect(writeText).toHaveBeenCalledWith('Prompt DB');
    expect(service.notice()).toContain('copiado');
    expect(service.configuration().database.status).toBe('pending');
    expect(service.error()).toBeNull();
  });

  it('copyPrompt muestra error no intrusivo si el portapapeles falla sin cambiar el estado', async () => {
    const writeText = jasmine.createSpy('writeText').and.rejectWith(new Error('permiso denegado'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    service.load(INTENT);
    flushLoad({ phase: 'construction' });
    const previous = service.configuration();

    await service.copyPrompt('uiMockups');

    expect(service.error()?.title).toContain('copiar el prompt');
    expect(service.configuration()).toEqual(previous);
  });

  it('continueToConstruction envía la acción con token y oculta el banner al quedar skipped', async () => {
    service.load(INTENT);
    flushLoad({ phase: 'construction' });

    const promise = service.continueToConstruction();
    const request = http.expectOne((candidate) => candidate.url === '/api/pre-construction/reminders/continue');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ intent: INTENT });
    expect(request.request.headers.get('x-viewer-token')).toBe('viewer-token');
    request.flush(
      rawState({
        database: { status: 'skipped' },
        uiMockups: { status: 'skipped' },
        applicability: { database: 'not-applicable', uiMockups: 'not-applicable' },
      }),
    );
    await promise;

    expect(service.configuration().database.status).toBe('skipped');
    expect(service.configuration().uiMockups.status).toBe('skipped');
    expect(service.bannerVisible()).toBeFalse();
    expect(service.error()).toBeNull();
  });

  it('continueToConstruction no rechaza ni bloquea si la API falla y conserva el estado', async () => {
    service.load(INTENT);
    flushLoad({ phase: 'construction' });
    const previous = service.configuration();

    const promise = service.continueToConstruction();
    http
      .expectOne((candidate) => candidate.url === '/api/pre-construction/reminders/continue')
      .flush(
        {
          type: '/problems/internal-error',
          title: 'Error interno',
          status: 500,
          detail: 'No se pudo completar la operación.',
          instance: '/api/pre-construction/reminders/continue',
        },
        { status: 500, statusText: 'Server Error' },
      );
    await promise;

    expect(service.error()?.status).toBe(500);
    expect(service.configuration()).toEqual(previous);
  });

  it('disableReminder envía la acción del recordatorio y actualiza el estado', async () => {
    service.load(INTENT);
    flushLoad({ phase: 'construction' });

    const promise = service.disableReminder('database');
    const request = http.expectOne(
      (candidate) =>
        candidate.url === '/api/pre-construction/reminders/database/disable' &&
        candidate.params.get('intent') === INTENT,
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ intent: INTENT });
    expect(request.request.headers.get('x-viewer-token')).toBe('viewer-token');
    request.flush(rawState({ database: { enabled: false }, applicability: { database: 'not-applicable' } }));
    await promise;

    expect(service.configuration().database.enabled).toBeFalse();
    expect(service.applicability().database).toBe('not-applicable');
  });

  it('approveReminder envía el intent y traduce el 409 a Problem sin perder el estado', async () => {
    service.load(INTENT);
    flushLoad({ phase: 'construction' });

    const promise = service.approveReminder('database');
    const request = http.expectOne((candidate) => candidate.url === '/api/pre-construction/reminders/database/approve');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ intent: INTENT });
    request.flush(
      {
        type: '/problems/conflict',
        title: 'Conflicto',
        status: 409,
        detail: 'El recordatorio no está en estado drafted o approved.',
        instance: '/api/pre-construction/reminders/database/approve',
      },
      { status: 409, statusText: 'Conflict' },
    );
    await promise;

    expect(service.error()?.status).toBe(409);
    expect(service.configuration().database.status).toBe('pending');
  });

  it('approveReminder actualiza el estado a approved cuando la API responde 200', async () => {
    service.load(INTENT);
    flushLoad({ phase: 'construction' });

    const promise = service.approveReminder('database');
    const request = http.expectOne((candidate) => candidate.url === '/api/pre-construction/reminders/database/approve');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ intent: INTENT });
    request.flush(rawState({ database: { status: 'approved' } }));
    await promise;

    expect(service.configuration().database.status).toBe('approved');
    expect(service.error()).toBeNull();
  });

  it('bannerVisible solo es true con enabled true, status pending y aplicabilidad applies', () => {
    service.load(INTENT);
    flushLoad({
      phase: 'construction',
      state: rawState({ database: { enabled: false }, uiMockups: { status: 'approved' } }),
    });
    expect(service.bannerVisible()).toBeFalse();

    service.load(INTENT);
    flushIntentRequests(INTENT, { phase: 'construction' });
    expect(service.bannerVisible()).toBeTrue();
  });

  it('recibe el snapshot SSE inicial y expone connected al recibir eventos', async () => {
    service.load(INTENT);
    flushLoad({ phase: 'construction' });
    await flushAsyncOperations();
    const source = preConstructionSource();
    expect(service.connectionState()).toBe('connecting');

    source.emit('reminders', rawState());
    await flushAsyncOperations();
    expect(service.connectionState()).toBe('connected');

    source.emit('artifacts', { artifacts: rawArtifacts(true, false) });
    await flushAsyncOperations();
    expect(service.connectionState()).toBe('connected');
    expect(service.databaseArtifact().exists).toBeTrue();
  });

  it('reconstruye un evento C2 dividido entre chunks del stream', async () => {
    service.load(INTENT);
    flushLoad({ phase: 'construction' });
    await flushAsyncOperations();
    const source = preConstructionSource();

    source.emitFragmented(
      'reminders',
      rawState({
        database: { status: 'skipped' },
        uiMockups: { status: 'skipped' },
        applicability: { database: 'not-applicable', uiMockups: 'not-applicable' },
      }),
      'fragmented-event-1',
    );
    await flushAsyncOperations();

    expect(service.configuration().database.status).toBe('skipped');
    expect(service.configuration().uiMockups.status).toBe('skipped');
    expect(service.bannerVisible()).toBeFalse();
  });

  it('reconecta el SSE nuevo con backoff exponencial y señal de estado de conexión', async () => {
    service.load(INTENT);
    flushLoad({ phase: 'construction' });
    await flushAsyncOperations();
    const first = preConstructionSource();
    first.emit('reminders', rawState(), 'event-1');
    await flushAsyncOperations();
    expect(service.connectionState()).toBe('connected');

    jasmine.clock().install();
    try {
      first.fail();
      await flushAsyncOperations();
      expect(service.connectionState()).toBe('reconnecting');
      const initialCount = preConstructionSources().length;
      jasmine.clock().tick(999);
      expect(preConstructionSources().length).toBe(initialCount);
      jasmine.clock().tick(1);
      await flushAsyncOperations();
      expect(preConstructionSources().length).toBe(initialCount + 1);
      expect(service.connectionState()).toBe('connecting');

      const second = preConstructionSources()[preConstructionSources().length - 1];
      expect(new Headers(second.init.headers).get('Last-Event-ID')).toBe('event-1');
      second.fail();
      await flushAsyncOperations();
      jasmine.clock().tick(1999);
      expect(preConstructionSources().length).toBe(initialCount + 1);
      jasmine.clock().tick(1);
      await flushAsyncOperations();
      expect(preConstructionSources().length).toBe(initialCount + 2);

      const third = preConstructionSources()[preConstructionSources().length - 1];
      third.fail();
      await flushAsyncOperations();
      jasmine.clock().tick(3999);
      expect(preConstructionSources().length).toBe(initialCount + 2);
      jasmine.clock().tick(1);
      await flushAsyncOperations();
      expect(preConstructionSources().length).toBe(initialCount + 3);

      const fourth = preConstructionSources()[preConstructionSources().length - 1];
      fourth.emit('reminders', rawState());
      await flushAsyncOperations();
      expect(service.connectionState()).toBe('connected');

      fourth.fail();
      await flushAsyncOperations();
      jasmine.clock().tick(999);
      expect(preConstructionSources().length).toBe(initialCount + 3);
      jasmine.clock().tick(1);
      await flushAsyncOperations();
      expect(preConstructionSources().length).toBe(initialCount + 4);
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('descarta eventos SSE obsoletos al recargar el mismo intent', async () => {
    service.load(INTENT);
    flushLoad({ phase: 'construction', state: rawState({ uiMockups: { tool: 'penpot' } }) });
    await flushAsyncOperations();
    const oldSource = preConstructionSource();

    service.load(INTENT);
    flushIntentRequests(INTENT, { phase: 'construction', state: rawState({ uiMockups: { tool: 'figma' } }) });
    await flushAsyncOperations();
    expect(service.configuration().uiMockups.tool).toBe('figma');
    expect(oldSource.init.signal?.aborted).toBeTrue();
    expect(service.configuration().uiMockups.tool).toBe('figma');
  });

  it('descarta respuestas de acciones obsoletas al cambiar de intent', async () => {
    const otherIntent = '261217-otro';
    service.load(INTENT);
    flushLoad({ phase: 'construction' });

    const action = service.continueToConstruction();
    const actionRequest = http.expectOne((candidate) => candidate.url === '/api/pre-construction/reminders/continue');

    service.load(otherIntent);
    flushIntentRequests(otherIntent, {
      phase: 'construction',
      state: rawState({ intent: otherIntent, uiMockups: { tool: 'figma' } }),
    });

    actionRequest.flush(
      rawState({
        database: { status: 'skipped' },
        uiMockups: { status: 'skipped' },
        applicability: { database: 'not-applicable', uiMockups: 'not-applicable' },
      }),
    );
    await action;

    expect(service.intent()).toBe(otherIntent);
    expect(service.configuration().database.status).toBe('pending');
    expect(service.configuration().uiMockups.tool).toBe('figma');
  });
});
