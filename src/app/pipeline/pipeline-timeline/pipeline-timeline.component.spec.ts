import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { StageView, ViewStatus } from '../../intents/models/intent-view.models';
import { PipelineTimelineComponent } from './pipeline-timeline.component';

function stage(
  name: string,
  phase: string,
  status: StageView['status'],
  active = false,
): StageView {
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

  it('agrupa las etapas por fase en orden y muestra su estado real', () => {
    setStatus('success');
    fixture.componentRef.setInput('stages', [
      stage('code-generation', 'construction', 'running', true),
      stage('requirements-analysis', 'inception', 'completed'),
    ]);
    fixture.detectChanges();

    const phases = fixture.nativeElement.querySelectorAll('[data-testid="pipeline-phase"]');
    expect(phases.length).toBe(2);
    expect(phases[0].textContent).toContain('Incepción');
    expect(phases[1].textContent).toContain('Construcción');
    expect(find('pipeline-timeline')?.textContent).toContain('Completada');
    expect(find('pipeline-timeline')?.textContent).toContain('En curso');
  });

  it('etiqueta un estado desconocido sin romper el timeline', () => {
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
});
