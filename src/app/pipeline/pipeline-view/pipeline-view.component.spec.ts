import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { provideRouter, Router } from '@angular/router';

import {
  adaptIntentDetail,
  adaptStageFiles,
  type IntentDetail,
  type IntentView,
  type StageArtifact,
  type StageView,
  type ViewStatus,
} from '../../intents/models/intent-view.models';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { ViewerStateService } from '../../intents/services/viewer-state.service';
import { PipelineViewComponent } from './pipeline-view.component';

class StateStub {
  readonly intents = signal<readonly IntentView[]>([]);
  readonly selected = signal<IntentDetail | null>(null);
  readonly selectedId = signal<string | null>(null);
  readonly detailStatus = signal<ViewStatus>('idle');
  readonly detailError = signal<string | null>(null);
  readonly load = jasmine.createSpy('load');
  readonly refresh = jasmine.createSpy('refresh');
  readonly select = jasmine.createSpy('select').and.callFake((id: string) => this.selectedId.set(id));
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

  private readonly drafts = new Map<string, { content: string; baseMtime: number }>();

  getDraft(path: string) {
    return this.drafts.get(path) ?? null;
  }

  setDraft(path: string, content: string, baseMtime: number): void {
    this.drafts.set(path, { content, baseMtime });
  }

  clearDraft(path: string): void {
    this.drafts.delete(path);
  }
}

function detail(
  stages: Array<Partial<StageView> & { name: string; phase: string }>,
  timingEvents: Array<{ time: string; event: string; fields: Record<string, string> }> = [],
  workflowOpen = true,
): IntentDetail {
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
    live: { stage: activeStage, stateCurrent: activeStage },
    pipelineEvents: timingEvents,
    workflowOpen,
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
        provideRouter([]),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(PipelineViewComponent);
  });

  it('carga el estado al iniciar', () => {
    fixture.detectChanges();
    expect(state.load).toHaveBeenCalled();
  });

  it('muestra el tablero Kanban y auto-selecciona la etapa activa con sus artefactos', () => {
    state.detailStatus.set('success');
    state.selected.set(
      detail([
        { name: 'requirements-analysis', phase: 'inception', status: 'completed' },
        { name: 'code-generation', phase: 'construction', status: 'running' },
      ]),
    );
    fixture.detectChanges();
    fixture.detectChanges();

    expect(find('pipeline-board')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="pipeline-phase"]').length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('[data-testid="pipeline-stage"]').length).toBe(2);
    expect(data.stageCalls.length).toBeGreaterThanOrEqual(1);
    expect(data.stageCalls[0].stage).toBe('code-generation');
    expect(find('stage-artifact')?.textContent).toContain('functional-spec.md');
  });

  it('muestra Unidades y Bolts y marca la unidad en vivo según el audit', () => {
    const rawDetail = {
      dirName: '261204-adopcion-aidlc',
      title: 'Adopcion aidlc',
      current: 'code-generation',
      stages: { construction: [{ name: 'code-generation', status: 'running' }] },
      live: { stage: 'code-generation', phase: 'construction', unit: 'u1-alpha' },
      units: [
        {
          id: 'U1',
          dir: 'u1-alpha',
          kind: 'service',
          complexity: 'M',
          bolt: 'Bolt 1',
          status: 'running',
          percent: 20,
          stages: [
            { name: 'functional-design', files: 2, done: true },
            { name: 'code-generation', files: 1, done: false },
          ],
        },
        {
          id: 'U2',
          dir: 'u2-beta',
          kind: 'ui',
          complexity: 'L',
          bolt: 'Bolt 2',
          status: 'pending',
          percent: 0,
          stages: [{ name: 'functional-design', files: 0, done: false }],
        },
      ],
    };
    state.detailStatus.set('success');
    state.selected.set(adaptIntentDetail(rawDetail));
    fixture.detectChanges();
    fixture.detectChanges();

    expect(find('units-bolts-board')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="bolt-row"]').length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('[data-testid="unit-card"]').length).toBe(2);
    expect(find('unit-live')?.textContent).toContain('En vivo');
    expect(find('pipeline-timeline')?.textContent).toContain('U1 · Bolt 1 · En vivo');
  });

  it('selecciona el intent activo al abrir Pipeline directamente', () => {
    state.intents.set([
      {
        id: '261204-otro',
        slug: 'otro',
        title: 'Otro',
        status: 'running',
        active: false,
        current: '',
        scope: '',
        progress: { done: 0, total: 0, percent: 0 },
        available: true,
      },
      {
        id: '261204-adopcion-aidlc',
        slug: 'adopcion-aidlc',
        title: 'Adopcion aidlc',
        status: 'running',
        active: true,
        current: 'code-generation',
        scope: '',
        progress: { done: 1, total: 2, percent: 50 },
        available: true,
      },
    ]);
    fixture.detectChanges();

    expect(state.select).toHaveBeenCalledOnceWith('261204-adopcion-aidlc');
  });

  it('actualiza los contadores localmente cada segundo sin recargar datos', () => {
    jasmine.clock().install();
    try {
      jasmine.clock().mockDate(new Date('2026-12-11T10:00:00Z'));
      state.detailStatus.set('success');
      state.selected.set(
        detail(
          [{ name: 'code-generation', phase: 'construction', status: 'running' }],
          [
            { time: '2026-12-11T10:00:00Z', event: 'WORKFLOW_STARTED', fields: {} },
            {
              time: '2026-12-11T10:00:00Z',
              event: 'STAGE_STARTED',
              fields: { Phase: 'construction', Stage: 'code-generation' },
            },
          ],
          true,
        ),
      );
      fixture.detectChanges();
      fixture.detectChanges();
      const initialCalls = data.stageCalls.length;
      const initialDuration = find('pipeline-total-duration')?.textContent;

      jasmine.clock().tick(1000);
      fixture.detectChanges();

      expect(find('pipeline-total-duration')?.textContent).not.toBe(initialDuration);
      expect(data.stageCalls.length).toBe(initialCalls);
    } finally {
      fixture.destroy();
      jasmine.clock().uninstall();
    }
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

  it('conserva el lector inline para un artefacto no Markdown y vuelve a artefactos', () => {
    data.stageFiles = adaptStageFiles({
      files: [
        {
          unit: 'u2-pipeline-document',
          name: 'result.json',
          path: 'aidlc/spaces/default/intents/x/result.json',
          size: 2048,
        },
      ],
    });
    state.detailStatus.set('success');
    state.selected.set(detail([{ name: 'code-generation', phase: 'construction', status: 'running' }]));
    fixture.detectChanges();
    fixture.detectChanges();
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);

    find('stage-artifact')?.click();
    fixture.detectChanges();

    expect(navigate).not.toHaveBeenCalled();
    expect(data.documentCalls).toEqual(['aidlc/spaces/default/intents/x/result.json']);
    expect(find('document-viewer')).not.toBeNull();
    expect(find('stage-artifact')).toBeNull();
    expect(find('pipeline-layout')?.classList.contains('document-open')).toBeTrue();
    expect(find('document-close')?.textContent).toContain('Volver a artefactos');

    find('document-close')?.click();
    fixture.detectChanges();
    expect(find('document-viewer')).toBeNull();
    expect(find('stage-artifact')).not.toBeNull();
    expect(find('pipeline-layout')?.classList.contains('document-open')).toBeFalse();
  });

  it('navega con contexto al workspace para un artefacto Markdown', async () => {
    state.selectedId.set('261204-adopcion-aidlc');
    state.detailStatus.set('success');
    state.selected.set(detail([{ name: 'code-generation', phase: 'construction', status: 'running' }]));
    fixture.detectChanges();
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const navigate = spyOn(router, 'navigate').and.resolveTo(true);
    find('stage-artifact')?.click();
    expect(navigate).toHaveBeenCalledWith(
      ['/workspace'],
      jasmine.objectContaining({
        queryParams: jasmine.objectContaining({
          path: 'aidlc/spaces/default/intents/x/functional-spec.md',
          intent: '261204-adopcion-aidlc',
          phase: 'construction',
          stage: 'code-generation',
          unit: 'u2-pipeline-document',
          returnTo: '/intents',
        }),
      }),
    );
  });

  it('usa Pipeline como retorno al abrir Markdown desde la ruta Pipeline', () => {
    state.selectedId.set('261204-adopcion-aidlc');
    state.detailStatus.set('success');
    state.selected.set(detail([{ name: 'code-generation', phase: 'construction', status: 'running' }]));
    fixture.detectChanges();
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    spyOnProperty(router, 'url', 'get').and.returnValue('/pipeline');
    const navigate = spyOn(router, 'navigate').and.resolveTo(true);

    find('stage-artifact')?.click();

    expect(navigate).toHaveBeenCalledWith(
      ['/workspace'],
      jasmine.objectContaining({ queryParams: jasmine.objectContaining({ returnTo: '/pipeline' }) }),
    );
  });

  it('cierra el archivo al seleccionar otro intent', () => {
    data.stageFiles = adaptStageFiles({
      files: [
        {
          unit: 'u2-pipeline-document',
          name: 'captura.png',
          path: 'aidlc/spaces/default/intents/x/captura.png',
          size: 2048,
        },
      ],
    });
    state.selectedId.set('261204-adopcion-aidlc');
    state.detailStatus.set('success');
    state.selected.set(detail([{ name: 'code-generation', phase: 'construction', status: 'running' }]));
    fixture.detectChanges();
    fixture.detectChanges();
    find('stage-artifact')?.click();
    fixture.detectChanges();
    expect(find('document-viewer')).not.toBeNull();

    state.selectedId.set('261205-otro');
    state.selected.set(null);
    fixture.detectChanges();

    expect(find('document-viewer')).toBeNull();
    expect(find('stage-artifact')).toBeNull();
  });

  it('cierra el archivo al seleccionar otra etapa de la fase', () => {
    data.stageFiles = adaptStageFiles({
      files: [
        {
          unit: 'u2-pipeline-document',
          name: 'captura.png',
          path: 'aidlc/spaces/default/intents/x/captura.png',
          size: 2048,
        },
      ],
    });
    state.selectedId.set('261204-adopcion-aidlc');
    state.detailStatus.set('success');
    state.selected.set(
      detail([
        { name: 'workspace-scaffold', phase: 'initialization', status: 'running' },
        { name: 'workspace-detection', phase: 'initialization', status: 'pending' },
      ]),
    );
    fixture.detectChanges();
    fixture.detectChanges();
    find('stage-artifact')?.click();
    fixture.detectChanges();
    expect(find('document-viewer')).not.toBeNull();

    const stages = fixture.nativeElement.querySelectorAll('[data-testid="pipeline-stage"]');
    (stages[1] as HTMLElement).click();
    fixture.detectChanges();

    expect(find('document-viewer')).toBeNull();
    expect(find('stage-artifact')).not.toBeNull();
    expect(data.stageCalls[data.stageCalls.length - 1].stage).toBe('workspace-detection');
  });

  it('muestra el estado vacío del pipeline cuando el intent no tiene etapas', () => {
    state.detailStatus.set('empty');
    state.selected.set(adaptIntentDetail({ dirName: 'x', stages: {} }));
    fixture.detectChanges();

    expect(find('pipeline-timeline-empty')).not.toBeNull();
  });
});
