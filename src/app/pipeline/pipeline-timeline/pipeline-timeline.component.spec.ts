import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { StageView, ViewStatus } from '../../intents/models/intent-view.models';
import { calculatePipelineMetrics } from '../models/pipeline-timing.models';
import { PipelineTimelineComponent } from './pipeline-timeline.component';

function stage(name: string, phase: string, status: StageView['status'], active = false): StageView {
  return {
    id: `${phase}:${name}`,
    name,
    phase,
    status,
    active,
    live: active,
    artifacts: [],
    action: 'EXECUTE',
  };
}

describe('PipelineTimelineComponent', () => {
  let fixture: ComponentFixture<PipelineTimelineComponent>;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  function setStatus(status: ViewStatus): void {
    fixture.componentRef.setInput('status', status);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PipelineTimelineComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(PipelineTimelineComponent);
  });

  it('muestra el estado de carga', () => {
    setStatus('loading');
    fixture.detectChanges();
    expect(find('pipeline-timeline-loading')).not.toBeNull();
  });

  it('muestra un estado vacío explicativo cuando no hay etapas', () => {
    setStatus('empty');
    fixture.detectChanges();
    expect(find('pipeline-timeline-empty')?.textContent).toContain('no tiene etapas');
  });

  it('muestra el error y permite reintentar', () => {
    setStatus('error');
    fixture.componentRef.setInput('error', 'No se pudo cargar el pipeline');
    fixture.detectChanges();

    expect(find('pipeline-timeline-error')?.textContent).toContain('No se pudo cargar el pipeline');

    const retry = jasmine.createSpy('retry');
    fixture.componentInstance.retry.subscribe(retry);
    find('pipeline-timeline-retry')?.click();
    expect(retry).toHaveBeenCalled();
  });

  it('muestra el tablero Kanban por fase en orden con el estado real de cada etapa', () => {
    setStatus('success');
    fixture.componentRef.setInput('stages', [
      stage('code-generation', 'construction', 'running', true),
      stage('requirements-analysis', 'inception', 'completed'),
    ]);
    fixture.detectChanges();

    expect(find('pipeline-board')).not.toBeNull();
    const phases = fixture.nativeElement.querySelectorAll('[data-testid="pipeline-phase"]');
    expect(phases.length).toBe(2);
    expect(phases[0].textContent).toContain('Incepción');
    expect(phases[1].textContent).toContain('Construcción');
    expect(fixture.nativeElement.querySelectorAll('[data-testid="pipeline-stage"]').length).toBe(2);
    expect(find('pipeline-timeline')?.textContent).toContain('Completada');
    expect(find('pipeline-timeline')?.textContent).toContain('En curso');
  });

  it('resume las etapas omitidas y muestra la fase omitida sin tarjetas', () => {
    setStatus('success');
    fixture.componentRef.setInput('stages', [
      stage('intent-capture', 'ideation', 'completed'),
      stage('market-research', 'ideation', 'skipped'),
      stage('deployment-execution', 'operation', 'skipped'),
    ]);
    fixture.detectChanges();

    const columns = fixture.nativeElement.querySelectorAll('[data-testid="pipeline-phase"]');
    expect(columns.length).toBe(2);
    expect(columns[0].textContent).toContain('1 etapa omitida');
    expect(columns[1].textContent).toContain('Fase omitida');
    expect(fixture.nativeElement.querySelectorAll('[data-testid="pipeline-stage"]').length).toBe(1);
  });

  it('muestra el tiempo total y la duración transcurrida junto a cada etapa', () => {
    const stages = [
      stage('code-generation', 'construction', 'running', true),
      stage('build-and-test', 'construction', 'pending'),
    ];
    setStatus('success');
    fixture.componentRef.setInput('stages', stages);
    fixture.componentRef.setInput(
      'metrics',
      calculatePipelineMetrics(
        [
          { time: '2026-12-11T10:00:00Z', event: 'WORKFLOW_STARTED', fields: {} },
          {
            time: '2026-12-11T10:02:00Z',
            event: 'STAGE_STARTED',
            fields: { Phase: 'construction', Stage: 'code-generation' },
          },
        ],
        stages,
        'construction:code-generation',
        true,
        Date.parse('2026-12-11T10:05:00Z'),
      ),
    );
    fixture.detectChanges();

    expect(find('pipeline-total-duration')?.textContent).toContain('5 min 0 s');
    expect(find('pipeline-stage-duration')?.textContent).toContain('3 min 0 s');
    expect(find('pipeline-timing-summary')?.textContent).not.toContain('Tiempo activo');
  });

  it('no muestra el archivo registrado en la actividad dentro del resumen de tiempos', () => {
    const stages = [stage('code-generation', 'construction', 'running', true)];
    setStatus('success');
    fixture.componentRef.setInput('stages', stages);
    fixture.componentRef.setInput(
      'metrics',
      calculatePipelineMetrics(
        [
          {
            time: '2026-12-11T10:04:00Z',
            event: 'ARTIFACT_UPDATED',
            fields: {
              File: 'aidlc/spaces/default/intents/demo/output.md',
              Phase: 'construction',
              Stage: 'code-generation',
              Unit: 'u1-demo',
            },
          },
        ],
        stages,
        'construction:code-generation',
        true,
        Date.parse('2026-12-11T10:05:00Z'),
      ),
    );
    fixture.detectChanges();

    expect(find('pipeline-current-file')).toBeNull();
    expect(find('pipeline-no-file')).toBeNull();
    expect(find('pipeline-timing-summary')?.textContent).not.toContain('output.md');
  });

  it('indica que la duración no está disponible si una etapa finalizada carece de marcas', () => {
    const stages = [stage('code-generation', 'construction', 'completed')];
    setStatus('success');
    fixture.componentRef.setInput('stages', stages);
    fixture.componentRef.setInput(
      'metrics',
      calculatePipelineMetrics([], stages, '', false, Date.parse('2026-12-11T10:05:00Z')),
    );
    fixture.detectChanges();

    expect(find('pipeline-stage-duration-unavailable')?.textContent).toContain('No disponible');
  });

  it('etiqueta un estado desconocido sin romper el tablero', () => {
    setStatus('partial');
    fixture.componentRef.setInput('stages', [
      stage('code-generation', 'construction', 'running'),
      stage('mystery-stage', 'construction', 'unknown'),
    ]);
    fixture.detectChanges();

    expect(find('pipeline-partial')).not.toBeNull();
    expect(find('pipeline-stage-unknown')).not.toBeNull();
    expect(find('pipeline-timeline')?.textContent).toContain('Desconocida');
    expect(find('pipeline-timeline')?.textContent).toContain('code-generation');
  });

  it('emite la etapa seleccionada al hacer clic', () => {
    setStatus('success');
    fixture.componentRef.setInput('stages', [stage('code-generation', 'construction', 'running')]);
    fixture.detectChanges();

    const selected: StageView[] = [];
    fixture.componentInstance.stageSelected.subscribe((value: StageView) => selected.push(value));
    find('pipeline-stage')?.click();

    expect(selected.length).toBe(1);
    expect(selected[0].name).toBe('code-generation');
  });

  it('muestra el contexto en vivo de la etapa activa cuando se informa', () => {
    setStatus('success');
    fixture.componentRef.setInput('stages', [stage('code-generation', 'construction', 'running', true)]);
    fixture.componentRef.setInput('activeContext', 'U1 · Bolt 1 · En vivo');
    fixture.detectChanges();

    expect(find('pipeline-timeline')?.textContent).toContain('U1 · Bolt 1 · En vivo');
    expect(find('pipeline-timeline')?.textContent).toContain('En vivo');
  });

  it('mueve el foco entre etapas con las flechas del teclado', () => {
    setStatus('success');
    fixture.componentRef.setInput('stages', [
      stage('requirements-analysis', 'inception', 'completed'),
      stage('code-generation', 'construction', 'running'),
    ]);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const buttons = host.querySelectorAll<HTMLButtonElement>('[data-testid="pipeline-stage"]');
    buttons[0].focus();
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();

    expect(document.activeElement).toBe(buttons[1]);
  });

  it('cambia a la vista Lista, contrae las fases inactivas y permite abrirlas', () => {
    setStatus('success');
    fixture.componentRef.setInput('stages', [
      stage('workspace-scaffold', 'initialization', 'completed'),
      stage('code-generation', 'construction', 'running', true),
    ]);
    fixture.detectChanges();
    (find('pipeline-view-list') as HTMLElement).click();
    fixture.detectChanges();

    expect(find('pipeline-board')).toBeNull();
    const toggles = fixture.nativeElement.querySelectorAll('[data-testid="pipeline-phase-toggle"]');
    expect(toggles[0].getAttribute('aria-expanded')).toBe('false');
    expect(toggles[1].getAttribute('aria-expanded')).toBe('true');
    expect(fixture.nativeElement.textContent).not.toContain('workspace-scaffold');
    (toggles[0] as HTMLElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('workspace-scaffold');
    (toggles[0] as HTMLElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('workspace-scaffold');

    (find('pipeline-view-board') as HTMLElement).click();
    fixture.detectChanges();
    expect(find('pipeline-board')).not.toBeNull();
  });
});
