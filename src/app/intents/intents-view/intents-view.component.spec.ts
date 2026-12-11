import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';

import type { IntentDetail, IntentView, RawIntentDetail, RawOverview, ViewStatus } from '../models/intent-view.models';
import { ViewerStateService } from '../services/viewer-state.service';
import { IntentsViewComponent } from './intents-view.component';

class StateStub {
  readonly intents = signal<readonly IntentView[]>([]);
  readonly selected = signal<IntentDetail | null>(null);
  readonly selectedId = signal<string | null>(null);
  readonly status = signal<ViewStatus>('idle');
  readonly detailStatus = signal<ViewStatus>('idle');
  readonly error = signal<string | null>(null);
  readonly detailError = signal<string | null>(null);
  readonly load = jasmine.createSpy('load');
  readonly refresh = jasmine.createSpy('refresh');
  readonly selections: string[] = [];

  select(id: string): void {
    this.selections.push(id);
    this.selectedId.set(id);
  }

  connectEvents(): void {
    // No-op en la prueba.
  }
}

function intent(id: string, active = false): IntentView {
  return {
    id,
    slug: id,
    title: id,
    status: 'running',
    active,
    current: '',
    scope: '',
    progress: { done: 0, total: 0, percent: 0 },
    available: true,
  };
}

describe('IntentsViewComponent', () => {
  let state: StateStub;
  let fixture: ComponentFixture<IntentsViewComponent>;

  beforeEach(async () => {
    state = new StateStub();
    await TestBed.configureTestingModule({
      imports: [IntentsViewComponent],
      providers: [provideRouter([]), provideHttpClient(), { provide: ViewerStateService, useValue: state }],
    }).compileComponents();
    fixture = TestBed.createComponent(IntentsViewComponent);
  });

  it('carga el estado al iniciar', () => {
    fixture.detectChanges();
    expect(state.load).toHaveBeenCalled();
  });

  it('conserva la lista y selecciona el intent activo para mostrar sus fases', () => {
    state.status.set('success');
    state.intents.set([intent('261204-otro'), intent('261204-adopcion-aidlc', true)]);
    fixture.detectChanges();

    expect(state.selections).toEqual(['261204-adopcion-aidlc']);
    expect(fixture.nativeElement.querySelector('[data-testid="intent-list"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="pipeline-timeline"]')).not.toBeNull();
  });
});

/**
 * Presupuesto de latencia del render inicial (NFR4.2 · T-RENDER).
 *
 * El reloj arranca al crear el componente y se detiene en el primer render con
 * datos (lista de intents y detalle). Se usa el `ViewerStateService` real con
 * la ACL real (`ViewerDataService` sobre `HttpClient`), de modo que el tiempo
 * medido recorre el camino cliente completo: arranque del componente, carga,
 * adaptación de la API, señales de estado y render en Chrome Headless. La API
 * simulada responde al instante; el presupuesto de la API (< 200 ms) es otro.
 * El umbral no se relaja: si la aserción falla, se investiga el componente.
 */
describe('IntentsViewComponent — presupuesto de render inicial (NFR4.2 · T-RENDER)', () => {
  const RENDER_BUDGET_MS = 1000;
  const INTENTS_IN_OVERVIEW = 12;
  const ACTIVE_INTENT_ID = '261204-adopcion-aidlc';
  const MAX_RENDER_ATTEMPTS = 5;

  class FakeEventSource {
    static instances: FakeEventSource[] = [];

    onmessage: ((event: MessageEvent<string>) => void) | null = null;
    onerror: ((event: Event) => void) | null = null;
    closed = false;

    constructor(readonly url: string) {
      FakeEventSource.instances.push(this);
    }

    close(): void {
      this.closed = true;
    }
  }

  interface WindowWithEventSource {
    EventSource: unknown;
  }

  /** Respuesta cruda de `GET /api/overview` con un volumen realista de intents. */
  function rawOverview(): RawOverview {
    return {
      intents: Array.from({ length: INTENTS_IN_OVERVIEW }, (_, index) => ({
        dirName: index === 0 ? ACTIVE_INTENT_ID : `2612${String(index + 10).padStart(2, '0')}-intent-${index + 1}`,
        slug: `intent-${index + 1}`,
        title: `Intent ${index + 1}`,
        status: 'running',
        active: index === 0,
        current: 'code-generation',
        scope: 'workshop',
        progress: { done: 5, total: 10 },
      })),
    };
  }

  /** Respuesta de `GET /api/intent` con detalle para el intent activo. */
  function rawDetail(): RawIntentDetail {
    return {
      dirName: ACTIVE_INTENT_ID,
      slug: 'adopcion-aidlc',
      title: 'Adopcion aidlc',
      current: 'code-generation',
      stages: {
        inception: [{ name: 'requirements-analysis', status: 'completed' }],
        construction: [{ name: 'code-generation', status: 'running' }],
      },
      live: { stage: 'code-generation', phase: 'construction' },
      progress: { done: 1, total: 2 },
    };
  }

  function isRenderedWithData(view: ComponentFixture<IntentsViewComponent>): boolean {
    const items = view.nativeElement.querySelectorAll('[data-testid="intent-item"]');
    const stages = view.nativeElement.querySelectorAll('[data-testid="pipeline-stage"]');
    return items.length === INTENTS_IN_OVERVIEW && stages.length === 1;
  }

  let http: HttpTestingController;
  let originalEventSource: unknown;
  let view: ComponentFixture<IntentsViewComponent> | null = null;

  beforeEach(async () => {
    originalEventSource = (window as unknown as WindowWithEventSource).EventSource;
    (window as unknown as WindowWithEventSource).EventSource = FakeEventSource;
    FakeEventSource.instances = [];

    await TestBed.configureTestingModule({
      imports: [IntentsViewComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    view?.destroy();
    view = null;
    http.verify();
    (window as unknown as WindowWithEventSource).EventSource = originalEventSource;
  });

  it('muestra la lista y las fases del intent en menos de 1 s', async () => {
    const overview = rawOverview();
    const detail = rawDetail();

    // El reloj arranca con el arranque del componente.
    const startedAt = performance.now();
    const created = TestBed.createComponent(IntentsViewComponent);
    view = created;

    let renderedWithData = false;
    for (let attempt = 0; attempt < MAX_RENDER_ATTEMPTS && !renderedWithData; attempt += 1) {
      created.detectChanges();
      for (const request of http.match(() => true)) {
        if (request.cancelled) continue;
        request.flush(
          request.request.url === '/api/overview'
            ? overview
            : request.request.url === '/api/intent'
              ? detail
              : { files: [] },
        );
      }
      created.detectChanges();
      renderedWithData = isRenderedWithData(created);
      if (!renderedWithData) await Promise.resolve();
    }

    const elapsedMs = performance.now() - startedAt;
    for (const request of http.match((req) => req.url === '/api/stage')) {
      if (!request.cancelled) request.flush({ files: [] });
    }
    console.info(
      `[T-RENDER] render inicial con datos: ${elapsedMs.toFixed(1)} ms (presupuesto < ${RENDER_BUDGET_MS} ms)`,
    );

    expect(renderedWithData).toBeTrue();
    expect(elapsedMs).toBeLessThan(RENDER_BUDGET_MS);
  });
});
