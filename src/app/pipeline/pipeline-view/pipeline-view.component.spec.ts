import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';

import {
  adaptIntentDetail,
  adaptStageFiles,
  type IntentDetail,
  type StageArtifact,
  type StageView,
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
