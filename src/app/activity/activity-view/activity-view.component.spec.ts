import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';

import type { ViewerEvent } from '../../intents/models/intent-view.models';
import { ToastService } from '../../shared/toast/toast.service';
import type { ActivityFeed } from '../models/activity-view.models';
import { ActivityDataService } from '../services/activity-data.service';
import { ActivityViewComponent } from './activity-view.component';

function feed(): ActivityFeed {
  return {
    events: [
      {
        id: 'a1',
        timestamp: '2026-12-05T10:00:00.000Z',
        event: 'STAGE_COMPLETED',
        stage: 'code-generation',
        actor: 'developer-agent',
      },
    ],
    dropped: 0,
  };
}

/**
 * Ejecuta detección de cambios hasta que la vista cumple la condición o se
 * agota el presupuesto; devuelve el tiempo transcurrido desde `start`.
 */
function renderUntil(
  fixture: ComponentFixture<ActivityViewComponent>,
  isRendered: () => boolean,
  start: number,
  budgetMs: number,
): number {
  while (!isRendered() && performance.now() - start < budgetMs) {
    fixture.detectChanges();
  }
  return performance.now() - start;
}

/** Registra el tiempo medido en la salida del runner. */
function logMeasurement(label: string, elapsedMs: number, budgetMs: number): void {
  console.log(`[NFR4.2 · ${label}] ${elapsedMs.toFixed(2)} ms (presupuesto < ${budgetMs} ms)`);
}

describe('ActivityViewComponent', () => {
  let fixture: ComponentFixture<ActivityViewComponent>;
  let getActivity: () => Observable<ActivityFeed>;
  let events$: Subject<ViewerEvent>;
  let toasts: { show: jasmine.Spy };

  beforeEach(async () => {
    events$ = new Subject<ViewerEvent>();
    toasts = { show: jasmine.createSpy('show') };
    getActivity = () => of(feed());

    await TestBed.configureTestingModule({
      imports: [ActivityViewComponent],
      providers: [
        {
          provide: ActivityDataService,
          useValue: {
            getActivity: () => getActivity(),
            subscribeEvents: () => events$.asObservable(),
          },
        },
        { provide: ToastService, useValue: toasts },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ActivityViewComponent);
  });

  afterEach(() => {
    events$.complete();
  });

  it('carga el feed y muestra el actor y la hora de cada evento', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('developer-agent');
    expect(fixture.nativeElement.textContent).toContain('10:00:00');
  });

  it('antepone el evento SSE y muestra un toast notable', () => {
    fixture.detectChanges();

    events$.next({
      type: 'notify',
      notification: {
        id: 'n1',
        message: 'Etapa fallida: code-generation',
        level: 'error',
        time: '2026-12-05T10:10:00.000Z',
        source: 'aidlc',
      },
    });
    fixture.detectChanges();

    const first = fixture.nativeElement.querySelector('[data-testid="activity-feed-event"]');
    expect(first.textContent).toContain('Etapa fallida');
    expect(first.textContent).toContain('aidlc');
    expect(toasts.show).toHaveBeenCalledWith('error', 'Etapa fallida: code-generation');
  });

  it('muestra el error cuando el feed no se puede cargar', () => {
    getActivity = () => throwError(() => new Error('fallo de red'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('fallo de red');
  });
});

/**
 * Presupuesto de latencia del reflejo de un evento SSE en el feed (NFR4.2 · T-SSE).
 *
 * El reloj arranca al emitir el evento por el `Subject` de eventos (el mismo
 * camino que recorre el `EventSource` del backend, contrato C2) y se detiene
 * cuando el DOM del feed ya muestra el evento nuevo. La medición se hace en el
 * runner real (Chrome Headless) con `performance.now()`. El umbral no se relaja:
 * si la aserción falla, se investiga el componente o el servicio.
 */
describe('ActivityViewComponent · reflejo de un evento SSE (NFR4.2 · T-SSE)', () => {
  const SSE_REFLECTION_BUDGET_MS = 1000;

  let events$: Subject<ViewerEvent>;
  let fixture: ComponentFixture<ActivityViewComponent>;

  function feedEventCount(): number {
    return fixture.nativeElement.querySelectorAll('[data-testid="activity-feed-event"]').length;
  }

  beforeEach(async () => {
    events$ = new Subject<ViewerEvent>();

    await TestBed.configureTestingModule({
      imports: [ActivityViewComponent],
      providers: [
        {
          provide: ActivityDataService,
          useValue: {
            getActivity: () => of(feed()),
            subscribeEvents: () => events$.asObservable(),
          },
        },
        // Doble mínimo: la medición de T-SSE es del feed, no del overlay de toasts.
        { provide: ToastService, useValue: { show: () => undefined } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ActivityViewComponent);
  });

  afterEach(() => {
    events$.complete();
  });

  it('refleja un evento SSE en el DOM del feed en menos de 1 s', () => {
    fixture.detectChanges();
    expect(feedEventCount()).toBe(1);

    const start = performance.now();
    events$.next({
      type: 'notify',
      notification: {
        id: 'n1',
        message: 'Etapa fallida: code-generation',
        level: 'error',
        time: '2026-12-05T10:10:00.000Z',
        source: 'aidlc',
      },
    });
    const elapsedMs = renderUntil(
      fixture,
      () => feedEventCount() === 2,
      start,
      SSE_REFLECTION_BUDGET_MS,
    );
    logMeasurement('T-SSE reflejo de un evento SSE en el feed', elapsedMs, SSE_REFLECTION_BUDGET_MS);

    // El feed pasó de un evento a dos: la medición no puede pasar en vacío.
    expect(feedEventCount()).toBe(2);
    const first = fixture.nativeElement.querySelector('[data-testid="activity-feed-event"]');
    expect(first.textContent).toContain('Etapa fallida');
    expect(elapsedMs).toBeLessThan(SSE_REFLECTION_BUDGET_MS);
  });
});

/**
 * Presupuesto de latencia de la visibilidad del toast (NFR4.2 · T-TOAST).
 *
 * El camino medido es el real de producción: evento SSE → `ToastService.show()`
 * → overlay del CDK → toast en el DOM. Por eso la prueba usa el `ToastService`
 * real (no un doble) y comprueba que el toast está montado **y visible**, no
 * solo que la señal cambió. La medición se hace en el runner real (Chrome
 * Headless) con `performance.now()`. El umbral no se relaja: si la aserción
 * falla, se investiga el componente o el servicio.
 */
describe('ActivityViewComponent · visibilidad del toast (NFR4.2 · T-TOAST)', () => {
  const TOAST_VISIBILITY_BUDGET_MS = 1000;

  let events$: Subject<ViewerEvent>;
  let fixture: ComponentFixture<ActivityViewComponent>;
  let toasts: ToastService;

  function toastElement(): HTMLElement | null {
    return document.querySelector<HTMLElement>('[data-testid="toast"]');
  }

  /** El toast está en el DOM y tiene caja de layout: se ve, no solo existe. */
  function isToastVisible(): boolean {
    const toast = toastElement();
    return toast !== null && toast.getClientRects().length > 0;
  }

  beforeEach(async () => {
    events$ = new Subject<ViewerEvent>();

    // Sin doble de `ToastService`: se usa el servicio real (providedIn: 'root').
    await TestBed.configureTestingModule({
      imports: [ActivityViewComponent],
      providers: [
        {
          provide: ActivityDataService,
          useValue: {
            getActivity: () => of(feed()),
            subscribeEvents: () => events$.asObservable(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ActivityViewComponent);
    toasts = TestBed.inject(ToastService);
  });

  afterEach(() => {
    events$.complete();
    toasts.clear();
    document.querySelectorAll('.cdk-overlay-container').forEach((node) => node.remove());
  });

  it('muestra el toast del evento en el DOM en menos de 1 s', () => {
    fixture.detectChanges();

    const start = performance.now();
    events$.next({
      type: 'notify',
      notification: {
        id: 'n1',
        message: 'Etapa fallida: code-generation',
        level: 'error',
        time: '2026-12-05T10:10:00.000Z',
        source: 'aidlc',
      },
    });
    const elapsedMs = renderUntil(fixture, isToastVisible, start, TOAST_VISIBILITY_BUDGET_MS);
    logMeasurement('T-TOAST toast visible', elapsedMs, TOAST_VISIBILITY_BUDGET_MS);

    const toast = toastElement();
    expect(toast).not.toBeNull();
    expect(toast?.textContent).toContain('Etapa fallida: code-generation');
    expect(elapsedMs).toBeLessThan(TOAST_VISIBILITY_BUDGET_MS);
  });
});
