import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject, of } from 'rxjs';

import {
  adaptIntentDetail,
  adaptStageFiles,
  type IntentDetail,
  type StageArtifact,
  type StageView,
  type ViewerEvent,
  type ViewStatus,
} from '../../intents/models/intent-view.models';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { ViewerStateService } from '../../intents/services/viewer-state.service';
import { PipelineViewComponent } from './pipeline-view.component';

class StateStub {
  readonly intents = signal([]);
  readonly selected = signal<IntentDetail | null>(null);
  readonly detailStatus = signal<ViewStatus>('idle');
  readonly detailError = signal<string | null>(null);
  readonly load = jasmine.createSpy('load');
  readonly refresh = jasmine.createSpy('refresh');
}

class DataStub {
  readonly stageCalls: Array<{ intent: string; phase: string; stage: string }> = [];
  stageFiles: StageArtifact[] = [];
  documentContent = '# Documento';
  documentCalls: string[] = [];

  getStageFiles(intent: string, phase: string, stage: string) {
    this.stageCalls.push({ intent, phase, stage });
    return of(this.stageFiles);
  }

  getDocument(path: string) {
    this.documentCalls.push(path);
    return of({ path, content: this.documentContent, kind: 'markdown' as const });
  }
}

/**
 * Doble de `ViewerDataService` para las mediciones de latencia: sirve el
 * detalle y los artefactos sin latencia artificial y expone el flujo SSE como
 * un `Subject`, de modo que el evento se emite desde la prueba y recorre el
 * mismo camino que en producción (`ViewerStateService` → señales → vista).
 */
class LatencyDataStub {
  readonly events$ = new Subject<ViewerEvent>();
  readonly stageCalls: Array<{ intent: string; phase: string; stage: string }> = [];
  readonly filesByStage: Record<string, StageArtifact[]> = {};
  detail: IntentDetail;

  constructor(detail: IntentDetail) {
    this.detail = detail;
  }

  getIntents() {
    return of([]);
  }

  getIntentState() {
    return of(this.detail);
  }

  subscribeEvents() {
    return this.events$.asObservable();
  }

  getStageFiles(intent: string, phase: string, stage: string) {
    this.stageCalls.push({ intent, phase, stage });
    return of(this.filesByStage[stage] ?? []);
  }

  getDocument(path: string) {
    return of({ path, content: '# Documento', kind: 'markdown' as const });
  }
}

function detail(stages: Array<Partial<StageView> & { name: string; phase: string }>): IntentDetail {
  const rawStages: Record<string, Array<{ name: string; status: string }>> = {};
  for (const item of stages) {
    rawStages[item.phase] = rawStages[item.phase] ?? [];
    rawStages[item.phase].push({ name: item.name, status: item.status ?? 'pending' });
  }
  const activeStage = stages.find((item) => item.status === 'running')?.name ?? stages[0]?.name ?? '';
  return adaptIntentDetail({
    dirName: '261204-adopcion-aidlc',
    current: activeStage,
    stages: rawStages,
    live: { stage: activeStage },
  });
}

describe('PipelineViewComponent', () => {
  let fixture: ComponentFixture<PipelineViewComponent>;
  let state: StateStub;
  let data: DataStub;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  beforeEach(async () => {
    state = new StateStub();
    data = new DataStub();
    data.stageFiles = adaptStageFiles({
      files: [
        {
          unit: 'u2-pipeline-document',
          name: 'functional-spec.md',
          path: 'aidlc/spaces/default/intents/x/functional-spec.md',
          size: 2048,
        },
      ],
    });

    await TestBed.configureTestingModule({
      imports: [PipelineViewComponent],
      providers: [
        { provide: ViewerStateService, useValue: state },
        { provide: ViewerDataService, useValue: data },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(PipelineViewComponent);
  });

  it('carga el estado al iniciar', () => {
    fixture.detectChanges();
    expect(state.load).toHaveBeenCalled();
  });

  it('muestra el timeline y auto-selecciona la etapa activa con sus artefactos', () => {
    state.detailStatus.set('success');
    state.selected.set(
      detail([
        { name: 'requirements-analysis', phase: 'inception', status: 'completed' },
        { name: 'code-generation', phase: 'construction', status: 'running' },
      ]),
    );
    fixture.detectChanges();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('[data-testid="pipeline-stage"]').length).toBe(2);
    expect(data.stageCalls.length).toBeGreaterThanOrEqual(1);
    expect(data.stageCalls[0].stage).toBe('code-generation');
    expect(find('stage-artifact')?.textContent).toContain('functional-spec.md');
  });

  it('carga los artefactos de la etapa seleccionada', () => {
    state.detailStatus.set('success');
    state.selected.set(
      detail([
        { name: 'requirements-analysis', phase: 'inception', status: 'completed' },
        { name: 'code-generation', phase: 'construction', status: 'running' },
      ]),
    );
    fixture.detectChanges();
    fixture.detectChanges();

    const stages = fixture.nativeElement.querySelectorAll('[data-testid="pipeline-stage"]');
    (stages[0] as HTMLElement).click();
    fixture.detectChanges();

    const last = data.stageCalls[data.stageCalls.length - 1];
    expect(last.stage).toBe('requirements-analysis');
    expect(last.phase).toBe('inception');
  });

  it('abre y cierra el documento de un artefacto', () => {
    state.detailStatus.set('success');
    state.selected.set(detail([{ name: 'code-generation', phase: 'construction', status: 'running' }]));
    fixture.detectChanges();
    fixture.detectChanges();

    find('stage-artifact')?.click();
    fixture.detectChanges();

    expect(data.documentCalls.length).toBe(1);
    expect(find('document-viewer')).not.toBeNull();

    find('document-close')?.click();
    fixture.detectChanges();
    expect(find('document-viewer')).toBeNull();
  });

  it('muestra el estado vacío del pipeline cuando el intent no tiene etapas', () => {
    state.detailStatus.set('empty');
    state.selected.set(adaptIntentDetail({ dirName: 'x', stages: {} }));
    fixture.detectChanges();

    expect(find('pipeline-timeline-empty')).not.toBeNull();
  });
});

/**
 * Presupuestos de latencia de NFR4.2 (render del timeline < 1 s y refresco por
 * SSE < 1 s). Cada aserción mide con `performance.now()` en el runner real
 * (Chrome Headless) y el tiempo medido se registra en la salida del runner. Los
 * umbrales no se relajan: si una medición los supera, se investiga el
 * componente o el servicio.
 */
describe('PipelineViewComponent · presupuestos de latencia (NFR4.2)', () => {
  const INTENT_ID = '261204-adopcion-aidlc';
  const TIMELINE_RENDER_BUDGET_MS = 1000;
  const SSE_REFRESH_BUDGET_MS = 1000;
  const SELECTED_STAGE = 'code-generation';
  const NEXT_ACTIVE_STAGE = 'build-and-test';
  const INITIAL_ARTIFACT = 'code-generation-plan.md';
  const REFRESHED_ARTIFACT = 'code-summary.md';

  let data: LatencyDataStub;
  let state: ViewerStateService;
  let fixture: ComponentFixture<PipelineViewComponent>;

  function artifactNamed(fileName: string): StageArtifact[] {
    return adaptStageFiles({
      files: [
        {
          unit: 'u2-pipeline-document',
          name: fileName,
          path: `aidlc/spaces/default/intents/${INTENT_ID}/construction/${fileName}`,
          size: 2048,
        },
      ],
    });
  }

  function activeStageText(): string {
    const active = fixture.nativeElement.querySelector(
      '[data-testid="pipeline-stage"][aria-current="step"]',
    );
    return active?.textContent ?? '';
  }

  function artifactText(): string {
    const artifact = fixture.nativeElement.querySelector('[data-testid="stage-artifact"]');
    return artifact?.textContent ?? '';
  }

  /**
   * Ejecuta detección de cambios hasta que la vista cumple la condición o se
   * agota el presupuesto; devuelve el tiempo transcurrido desde `start`.
   */
  function renderUntil(isRendered: () => boolean, start: number, budgetMs: number): number {
    while (!isRendered() && performance.now() - start < budgetMs) {
      fixture.detectChanges();
    }
    return performance.now() - start;
  }

  function logMeasurement(label: string, elapsedMs: number, budgetMs: number): void {
    console.log(`[NFR4.2 · ${label}] ${elapsedMs.toFixed(2)} ms (presupuesto < ${budgetMs} ms)`);
  }

  beforeEach(async () => {
    data = new LatencyDataStub(
      detail([
        { name: 'requirements-analysis', phase: 'inception', status: 'completed' },
        { name: SELECTED_STAGE, phase: 'construction', status: 'running' },
        { name: NEXT_ACTIVE_STAGE, phase: 'construction', status: 'pending' },
      ]),
    );
    data.filesByStage[SELECTED_STAGE] = artifactNamed(INITIAL_ARTIFACT);

    await TestBed.configureTestingModule({
      imports: [PipelineViewComponent],
      providers: [{ provide: ViewerDataService, useValue: data }],
    }).compileComponents();
    state = TestBed.inject(ViewerStateService);
  });

  it('T-RENDER: renderiza el timeline con los artefactos de la etapa activa en menos de 1 s', () => {
    // El shell ya seleccionó el intent: la vista arranca con el detalle cargado.
    state.select(INTENT_ID);

    const start = performance.now();
    fixture = TestBed.createComponent(PipelineViewComponent);
    const elapsedMs = renderUntil(
      () => activeStageText().includes(SELECTED_STAGE) && artifactText().includes(INITIAL_ARTIFACT),
      start,
      TIMELINE_RENDER_BUDGET_MS,
    );
    logMeasurement('T-RENDER render inicial del timeline', elapsedMs, TIMELINE_RENDER_BUDGET_MS);

    expect(fixture.nativeElement.querySelectorAll('[data-testid="pipeline-stage"]').length).toBe(3);
    expect(activeStageText()).toContain(SELECTED_STAGE);
    expect(artifactText()).toContain(INITIAL_ARTIFACT);
    expect(elapsedMs).toBeLessThan(TIMELINE_RENDER_BUDGET_MS);
  });

  it('T-SSE: refleja un evento SSE (etapa activa y artefactos recargados) en menos de 1 s', () => {
    // La vista ya está renderizada con el estado inicial y la suscripción SSE
    // abierta por `ViewerStateService` al arrancar el componente.
    state.select(INTENT_ID);
    fixture = TestBed.createComponent(PipelineViewComponent);
    renderUntil(
      () => activeStageText().includes(SELECTED_STAGE) && artifactText().includes(INITIAL_ARTIFACT),
      performance.now(),
      TIMELINE_RENDER_BUDGET_MS,
    );
    expect(artifactText()).toContain(INITIAL_ARTIFACT);

    // El backend ya tiene el nuevo estado cuando llega el evento: la etapa
    // activa avanza y la etapa seleccionada produce un artefacto nuevo.
    data.detail = detail([
      { name: 'requirements-analysis', phase: 'inception', status: 'completed' },
      { name: SELECTED_STAGE, phase: 'construction', status: 'completed' },
      { name: NEXT_ACTIVE_STAGE, phase: 'construction', status: 'running' },
    ]);
    data.filesByStage[SELECTED_STAGE] = artifactNamed(REFRESHED_ARTIFACT);
    const callsBefore = data.stageCalls.length;

    const start = performance.now();
    data.events$.next({ type: 'sync' });
    const elapsedMs = renderUntil(
      () =>
        data.stageCalls.length > callsBefore &&
        activeStageText().includes(NEXT_ACTIVE_STAGE) &&
        artifactText().includes(REFRESHED_ARTIFACT),
      start,
      SSE_REFRESH_BUDGET_MS,
    );
    logMeasurement('T-SSE reflejo de un evento SSE', elapsedMs, SSE_REFRESH_BUDGET_MS);

    expect(activeStageText()).toContain(NEXT_ACTIVE_STAGE);
    expect(artifactText()).toContain(REFRESHED_ARTIFACT);
    expect(data.stageCalls[data.stageCalls.length - 1].stage).toBe(SELECTED_STAGE);
    expect(elapsedMs).toBeLessThan(SSE_REFRESH_BUDGET_MS);
  });
});
