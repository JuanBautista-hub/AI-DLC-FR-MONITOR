import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of } from 'rxjs';

import {
  adaptIntentDetail,
  type IntentDetail,
  type IntentView,
  type SpaceView,
  type ViewerEvent,
} from '../models/intent-view.models';
import { ToastService } from '../../shared/toast/toast.service';
import { ViewerDataService, ViewerProblemError } from './viewer-data.service';
import { ViewerStateService } from './viewer-state.service';

class FakeViewerDataService {
  readonly intentsSubject = new Subject<IntentView[]>();
  readonly detailSubject = new Subject<IntentDetail>();
  readonly eventsSubject = new Subject<ViewerEvent>();

  intentsCalls = 0;
  detailCalls = 0;
  eventsCalls = 0;
  lastDetailId = '';
  active = 'default';
  intentsSpace = '';
  spaces: SpaceView[] = [
    { name: 'default', default: true },
    { name: 'alpha', default: false },
  ];
  readonly activeSpace = (): string => this.active;

  setActiveSpace(space: string): void {
    this.active = space;
  }

  getSpaces(): Observable<SpaceView[]> {
    return of(this.spaces);
  }

  getIntents(): Observable<IntentView[]> {
    this.intentsCalls += 1;
    this.intentsSpace = this.active;
    return this.intentsSubject.asObservable();
  }

  getIntentState(id: string): Observable<IntentDetail> {
    this.detailCalls += 1;
    this.lastDetailId = id;
    return this.detailSubject.asObservable();
  }

  subscribeEvents(): Observable<ViewerEvent> {
    this.eventsCalls += 1;
    return this.eventsSubject.asObservable();
  }
}

function intent(id: string, available = true): IntentView {
  return {
    id,
    slug: id,
    title: id,
    status: 'running',
    active: false,
    current: '',
    scope: '',
    progress: { done: 0, total: 0, percent: 0 },
    available,
  };
}

function detail(stageName: string): IntentDetail {
  return adaptIntentDetail({
    dirName: '261204-adopcion-aidlc',
    stages: { construction: [{ name: stageName, status: 'running' }] },
    live: { stage: stageName },
  });
}

describe('ViewerStateService', () => {
  let service: ViewerStateService;
  let data: FakeViewerDataService;
  let toasts: { show: jasmine.Spy };

  beforeEach(() => {
    data = new FakeViewerDataService();
    toasts = { show: jasmine.createSpy('show') };
    TestBed.configureTestingModule({
      providers: [
        ViewerStateService,
        { provide: ViewerDataService, useValue: data },
        { provide: ToastService, useValue: toasts },
      ],
    });
    service = TestBed.inject(ViewerStateService);
  });

  afterEach(() => {
    service.ngOnDestroy();
  });

  it('arranca sin datos y sin error', () => {
    expect(service.intents()).toEqual([]);
    expect(service.selected()).toBeNull();
    expect(service.status()).toBe('idle');
    expect(service.error()).toBeNull();
  });

  it('muestra carga y luego los intents con su estado real', () => {
    service.loadIntents();
    expect(service.status()).toBe('loading');

    data.intentsSubject.next([intent('261204-adopcion-aidlc')]);

    expect(service.intents().length).toBe(1);
    expect(service.status()).toBe('success');
    expect(service.error()).toBeNull();
  });

  it('deriva el estado vacío cuando no hay intents', () => {
    service.loadIntents();
    data.intentsSubject.next([]);
    expect(service.status()).toBe('empty');
  });

  it('deriva el estado parcial cuando algún intent no está disponible', () => {
    service.loadIntents();
    data.intentsSubject.next([intent('261204-ok'), intent('261204-roto', false)]);
    expect(service.status()).toBe('partial');
  });

  it('expone el error de carga sin romper el estado', () => {
    service.loadIntents();
    data.intentsSubject.error(
      new ViewerProblemError({ type: 'about:blank', title: 'No se pudo conectar con la API', status: 0 }),
    );

    expect(service.status()).toBe('error');
    expect(service.error()).toContain('No se pudo conectar');
  });

  it('carga el detalle del intent seleccionado', () => {
    service.select('261204-adopcion-aidlc');

    expect(service.selectedId()).toBe('261204-adopcion-aidlc');
    expect(service.detailStatus()).toBe('loading');
    expect(data.lastDetailId).toBe('261204-adopcion-aidlc');

    data.detailSubject.next(detail('code-generation'));

    expect(service.selected()?.activeStage).toBe('code-generation');
    expect(service.detailStatus()).toBe('success');
  });

  it('refresca lista y detalle al recibir un evento SSE de cambio', () => {
    service.loadIntents();
    data.intentsSubject.next([intent('261204-adopcion-aidlc')]);
    service.select('261204-adopcion-aidlc');
    data.detailSubject.next(detail('domain-design'));
    service.connectEvents();

    const intentsBefore = data.intentsCalls;
    const detailBefore = data.detailCalls;

    data.eventsSubject.next({ type: 'change', time: '2026-12-05T00:00:00Z' });

    expect(data.intentsCalls).toBe(intentsBefore + 1);
    expect(data.detailCalls).toBe(detailBefore + 1);
  });

  it('refresca en segundo plano sin volver al estado de carga', () => {
    service.loadIntents();
    data.intentsSubject.next([intent('261204-adopcion-aidlc')]);
    service.connectEvents();

    data.eventsSubject.next({ type: 'change' });
    expect(service.status()).toBe('success');

    data.intentsSubject.next([intent('261204-adopcion-aidlc'), intent('261205-otro')]);
    expect(service.intents().length).toBe(2);
  });

  it('ignora eventos SSE que no afectan a los intents', () => {
    service.loadIntents();
    service.connectEvents();
    const intentsBefore = data.intentsCalls;

    data.eventsSubject.next({ type: 'approval' });

    expect(data.intentsCalls).toBe(intentsBefore);
  });

  it('muestra un toast para una notificación SSE legible mientras está en Intents', () => {
    service.connectEvents();

    data.eventsSubject.next({
      type: 'notify',
      notification: { message: 'Etapa fallida: code-generation', level: 'error' },
    });

    expect(toasts.show).toHaveBeenCalledOnceWith('error', 'Etapa fallida: code-generation');
  });

  it('no muestra un toast vacío para eventos de sincronización', () => {
    service.connectEvents();

    data.eventsSubject.next({ type: 'sync', source: 'aidlc' });

    expect(toasts.show).not.toHaveBeenCalled();
  });

  it('no duplica la suscripción SSE si se conecta dos veces', () => {
    service.loadIntents();
    service.connectEvents();
    service.connectEvents();

    const intentsBefore = data.intentsCalls;
    data.eventsSubject.next({ type: 'sync', source: 'aidlc' });

    expect(data.intentsCalls).toBe(intentsBefore + 1);
  });

  it('refleja el estado reconciliado del audit y no el declarado', () => {
    service.select('261204-adopcion-aidlc');
    data.detailSubject.next(
      adaptIntentDetail({
        dirName: '261204-adopcion-aidlc',
        current: 'code-generation',
        stages: {
          construction: [
            { name: 'domain-design', status: 'running' },
            { name: 'code-generation', status: 'declared' },
          ],
        },
        live: { stage: 'domain-design', phase: 'construction', stateCurrent: 'code-generation', mismatch: true },
      }),
    );

    expect(service.selected()?.activeStage).toBe('domain-design');
    expect(service.selected()?.mismatch).toBeTrue();
  });

  it('actualiza la etapa activa al refrescar por SSE', () => {
    service.select('261204-adopcion-aidlc');
    data.detailSubject.next(detail('code-generation'));
    service.connectEvents();

    data.eventsSubject.next({ type: 'change' });
    data.detailSubject.next(detail('domain-design'));

    expect(service.selected()?.activeStage).toBe('domain-design');
  });

  /**
   * Presupuesto de latencia del reflejo de un evento SSE (NFR4.2 · T-SSE).
   *
   * El reloj arranca al emitir el evento por el `Subject` de eventos y se
   * detiene cuando las señales del servicio reflejan el cambio (lista
   * refrescada y etapa activa nueva). El umbral no se relaja: si la aserción
   * falla, se investiga el servicio.
   */
  it('refleja un evento SSE en las señales en menos de 1 s (NFR4.2 · T-SSE)', () => {
    const SSE_BUDGET_MS = 1000;
    const refreshed = Array.from({ length: 25 }, (_, index) =>
      intent(`2612${String(index + 10).padStart(2, '0')}-intent-${index + 1}`),
    );

    service.loadIntents();
    data.intentsSubject.next([intent('261204-adopcion-aidlc')]);
    service.select('261204-adopcion-aidlc');
    data.detailSubject.next(detail('code-generation'));
    service.connectEvents();

    const startedAt = performance.now();
    data.eventsSubject.next({ type: 'sync', source: 'aidlc' });
    data.intentsSubject.next(refreshed);
    data.detailSubject.next(detail('domain-design'));
    const reflected =
      service.intents().length === refreshed.length && service.selected()?.activeStage === 'domain-design';
    const elapsedMs = performance.now() - startedAt;

    console.info(`[T-SSE] reflejo de un evento SSE: ${elapsedMs.toFixed(2)} ms (presupuesto < ${SSE_BUDGET_MS} ms)`);

    expect(reflected).toBeTrue();
    expect(elapsedMs).toBeLessThan(SSE_BUDGET_MS);
  });

  it('carga el catálogo de spaces disponible', () => {
    service.loadSpaces();
    expect(service.spaces().map((space) => space.name)).toEqual(['default', 'alpha']);
    expect(service.activeSpace()).toBe('default');
  });

  it('al cambiar de space limpia la selección, recarga intents y reconecta SSE', () => {
    service.load();
    data.intentsSubject.next([intent('261204-adopcion-aidlc')]);
    service.select('261204-adopcion-aidlc');
    data.detailSubject.next(detail('code-generation'));
    const eventsBefore = data.eventsCalls;
    const intentsBefore = data.intentsCalls;

    service.setActiveSpace('alpha');

    expect(service.activeSpace()).toBe('alpha');
    expect(service.selectedId()).toBeNull();
    expect(service.selected()).toBeNull();
    expect(service.intents()).toEqual([]);
    expect(data.active).toBe('alpha');
    expect(data.intentsCalls).toBe(intentsBefore + 1);
    expect(data.intentsSpace).toBe('alpha');
    expect(data.eventsCalls).toBe(eventsBefore + 1);
  });
});
