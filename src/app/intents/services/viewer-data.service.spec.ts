import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import type {
  DocumentView,
  IntentDetail,
  IntentView,
  SpaceView,
  StageArtifact,
  ViewerEvent,
} from '../models/intent-view.models';
import { ACTIVE_SPACE_STORAGE_KEY, ViewerDataService, ViewerProblemError } from './viewer-data.service';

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
}

interface WindowWithEventSource {
  EventSource: unknown;
}

describe('ViewerDataService', () => {
  let service: ViewerDataService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.removeItem(ACTIVE_SPACE_STORAGE_KEY);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ViewerDataService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    service.setActiveSpace('default');
    localStorage.removeItem(ACTIVE_SPACE_STORAGE_KEY);
    http.verify();
  });

  it('adapta /api/spaces y marca el space por defecto', () => {
    let spaces: SpaceView[] | undefined;
    service.getSpaces().subscribe((list) => (spaces = list));
    http.expectOne('/api/spaces').flush({
      spaces: [
        { name: 'default', default: true },
        { name: 'alpha', default: false },
      ],
      default: 'default',
    });
    expect(spaces).toEqual([
      { name: 'default', default: true },
      { name: 'alpha', default: false },
    ]);
  });

  it('propaga el space activo en las consultas HTTP y lo persiste', () => {
    service.setActiveSpace('alpha');
    expect(localStorage.getItem(ACTIVE_SPACE_STORAGE_KEY)).toBe('alpha');
    expect(service.activeSpace()).toBe('alpha');

    service.getIntents().subscribe();
    const overview = http.expectOne((request) => request.url === '/api/overview');
    expect(overview.request.params.get('space')).toBe('alpha');
    overview.flush({ space: 'alpha', intents: [] });

    service.getIntentState('261204-demo').subscribe();
    const detail = http.expectOne((request) => request.url === '/api/intent');
    expect(detail.request.params.get('space')).toBe('alpha');
    detail.flush({ dirName: '261204-demo', stages: {} });
  });

  it('rechaza abrir un documento de otro space sin llamar a la API', () => {
    service.setActiveSpace('alpha');
    let received: unknown;
    service.getDocument('aidlc/spaces/default/intents/x/spec.md').subscribe({
      error: (error: unknown) => (received = error),
    });
    http.expectNone('/api/file');
    expect(received instanceof ViewerProblemError).toBeTrue();
    expect((received as ViewerProblemError).problem.title).toContain('otro espacio');
  });

  it('guarda el documento usando token y versión de archivo', () => {
    let saved: number | undefined;
    service.saveDocument('aidlc/doc.md', 'texto nuevo', 123).subscribe((mtime) => {
      saved = mtime;
    });
    http.expectOne('/api/overview').flush({ token: 'token-local', intents: [] });
    const request = http.expectOne((req) => req.url === '/api/file' && req.method === 'PUT');
    expect(request.request.headers.get('x-viewer-token')).toBe('token-local');
    expect(request.request.body).toEqual({ content: 'texto nuevo', baseMtime: 123 });
    request.flush({ ok: true, mtimeMs: 456 });
    expect(saved).toBe(456);
  });

  it('propaga el conflicto al guardar sin sobrescribir la versión nueva', () => {
    let failure: unknown;
    service.saveDocument('aidlc/doc.md', 'texto', 123).subscribe({
      error: (error: unknown) => {
        failure = error;
      },
    });
    http.expectOne('/api/overview').flush({ token: 'token-local', intents: [] });
    http
      .expectOne((req) => req.url === '/api/file' && req.method === 'PUT')
      .flush({ error: 'El archivo cambió en disco' }, { status: 409, statusText: 'Conflict' });
    expect((failure as ViewerProblemError).problem.status).toBe(409);
  });

  it('adapta /api/overview a view models de intents', () => {
    let result: IntentView[] | undefined;

    service.getIntents().subscribe((list) => {
      result = list;
    });

    const request = http.expectOne('/api/overview');
    expect(request.request.method).toBe('GET');
    request.flush({
      intents: [
        {
          dirName: '261204-adopcion-aidlc',
          slug: 'adopcion-aidlc',
          current: 'code-generation',
          progress: { done: 5, total: 10 },
        },
      ],
    });

    expect(result?.length).toBe(1);
    expect(result?.[0].id).toBe('261204-adopcion-aidlc');
    expect(result?.[0].current).toBe('code-generation');
    expect(result?.[0].progress.percent).toBe(50);
  });

  it('adapta /api/intent al detalle reconciliado (gana el audit)', () => {
    let result: IntentDetail | undefined;

    service.getIntentState('261204-adopcion-aidlc').subscribe((detail) => {
      result = detail;
    });

    const request = http.expectOne(
      (candidate) => candidate.url === '/api/intent' && candidate.params.get('name') === '261204-adopcion-aidlc',
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      dirName: '261204-adopcion-aidlc',
      current: 'code-generation',
      stages: {
        construction: [
          { name: 'domain-design', status: 'running' },
          { name: 'code-generation', status: 'declared' },
        ],
      },
      live: { stage: 'domain-design', phase: 'construction', stateCurrent: 'code-generation', mismatch: true },
    });

    expect(result?.activeStage).toBe('domain-design');
    expect(result?.mismatch).toBeTrue();
    expect(result?.stages.find((stage) => stage.name === 'code-generation')?.status).toBe('declared');
  });

  it('propaga un error RFC 9457 como ViewerProblemError', () => {
    let received: unknown;

    service.getIntents().subscribe({
      error: (error: unknown) => {
        received = error;
      },
    });

    http
      .expectOne('/api/overview')
      .flush(
        { type: 'about:blank', title: 'Fallo del servidor', status: 500, detail: 'No se pudo leer el workspace' },
        { status: 500, statusText: 'Server Error', headers: { 'Content-Type': 'application/problem+json' } },
      );

    expect(received instanceof ViewerProblemError).toBeTrue();
    const problem = (received as ViewerProblemError).problem;
    expect(problem.title).toBe('Fallo del servidor');
    expect(problem.status).toBe(500);
  });

  it('tolera el formato legado { error } en los fallos', () => {
    let received: unknown;

    service.getIntentState('no-existe').subscribe({
      error: (error: unknown) => {
        received = error;
      },
    });

    http
      .expectOne((candidate) => candidate.url === '/api/intent')
      .flush({ error: 'intent no encontrado' }, { status: 404, statusText: 'Not Found' });

    expect(received instanceof ViewerProblemError).toBeTrue();
    expect((received as ViewerProblemError).problem.title).toBe('intent no encontrado');
    expect((received as ViewerProblemError).problem.status).toBe(404);
  });

  it('adapta los artefactos de etapa desde /api/stage', () => {
    let result: StageArtifact[] | undefined;

    service.getStageFiles('261204-adopcion-aidlc', 'construction', 'code-generation').subscribe((files) => {
      result = files;
    });

    const request = http.expectOne(
      (candidate) =>
        candidate.url === '/api/stage' &&
        candidate.params.get('intent') === '261204-adopcion-aidlc' &&
        candidate.params.get('phase') === 'construction' &&
        candidate.params.get('stage') === 'code-generation',
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      files: [
        {
          unit: 'u2-pipeline-document',
          name: 'code-generation-plan.md',
          path: 'aidlc/spaces/default/intents/x/code-generation-plan.md',
          size: 1024,
          mtimeMs: 10,
        },
      ],
    });

    expect(result?.length).toBe(1);
    expect(result?.[0].name).toBe('code-generation-plan.md');
    expect(result?.[0].kind).toBe('markdown');
    expect(result?.[0].readable).toBeTrue();
  });

  it('abre un documento de texto desde /api/file e infiere su tipo', () => {
    let result: DocumentView | undefined;

    service.getDocument('aidlc/spaces/default/intents/x/spec.md').subscribe((document) => {
      result = document;
    });

    const request = http.expectOne(
      (candidate) =>
        candidate.url === '/api/file' && candidate.params.get('path') === 'aidlc/spaces/default/intents/x/spec.md',
    );
    request.flush({ content: '# Título', mtimeMs: 10 });

    expect(result?.content).toBe('# Título');
    expect(result?.kind).toBe('markdown');
  });

  it('rechaza una ruta de documento no confinada sin llamar a la API', () => {
    let received: unknown;

    service.getDocument('../secreto.md').subscribe({
      error: (error: unknown) => {
        received = error;
      },
    });

    http.expectNone((candidate) => candidate.url === '/api/file');
    expect(received instanceof ViewerProblemError).toBeTrue();
    expect((received as ViewerProblemError).problem.title).toContain('no permitida');
  });

  it('sirve imágenes desde /raw sin pedir el contenido a la API', () => {
    let result: DocumentView | undefined;

    service.getDocument('aidlc/captura.png').subscribe((document) => {
      result = document;
    });

    http.expectNone((candidate) => candidate.url === '/api/file');
    expect(result?.kind).toBe('image');
    expect(result?.content).toBe('');
  });

  describe('subscribeEvents', () => {
    let originalEventSource: unknown;

    beforeEach(() => {
      originalEventSource = (window as unknown as WindowWithEventSource).EventSource;
      (window as unknown as WindowWithEventSource).EventSource = FakeEventSource;
      FakeEventSource.instances = [];
    });

    afterEach(() => {
      (window as unknown as WindowWithEventSource).EventSource = originalEventSource;
    });

    it('abre /api/events y emite los eventos JSON', () => {
      const events: ViewerEvent[] = [];

      const subscription = service.subscribeEvents().subscribe((event) => events.push(event));

      expect(FakeEventSource.instances.length).toBe(1);
      const source = FakeEventSource.instances[0];
      expect(source.url).toBe('/api/events');

      source.onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ type: 'change', time: '2026-12-05T00:00:00Z' }) }),
      );

      expect(events.length).toBe(1);
      expect(events[0].type).toBe('change');

      subscription.unsubscribe();
      expect(source.closed).toBeTrue();
    });

    it('comparte llamadas independientes, conserva consumidores y reabre tras el último', () => {
      const received: ViewerEvent[] = [];
      const first = service.subscribeEvents().subscribe();
      const second = service.subscribeEvents().subscribe((event) => received.push(event));
      expect(FakeEventSource.instances.length).toBe(1);
      first.unsubscribe();
      expect(FakeEventSource.instances[0].closed).toBeFalse();
      FakeEventSource.instances[0].onmessage?.(
        new MessageEvent('message', { data: JSON.stringify({ type: 'change' }) }),
      );
      expect(received.length).toBe(1);
      second.unsubscribe();
      expect(FakeEventSource.instances[0].closed).toBeTrue();
      const third = service.subscribeEvents().subscribe();
      expect(FakeEventSource.instances.length).toBe(2);
      third.unsubscribe();
    });

    it('ignora eventos malformados sin romper la suscripción', () => {
      const events: ViewerEvent[] = [];

      const subscription = service.subscribeEvents().subscribe((event) => events.push(event));
      const source = FakeEventSource.instances[0];

      source.onmessage?.(new MessageEvent('message', { data: '{no-es-json' }));
      source.onmessage?.(new MessageEvent('message', { data: JSON.stringify({ time: 'sin tipo' }) }));

      expect(events.length).toBe(0);
      subscription.unsubscribe();
    });

    it('incluye space y reconecta SSE cuando cambia el space activo', () => {
      service.setActiveSpace('alpha');
      const subscription = service.subscribeEvents().subscribe();
      expect(FakeEventSource.instances.length).toBe(1);
      const first = FakeEventSource.instances[0];
      expect(first.url).toBe('/api/events?space=alpha');

      service.setActiveSpace('beta');
      expect(first.closed).toBeTrue();
      expect(FakeEventSource.instances.length).toBe(2);
      expect(FakeEventSource.instances[1].url).toBe('/api/events?space=beta');

      subscription.unsubscribe();
      expect(FakeEventSource.instances[1].closed).toBeTrue();
    });
  });
});
