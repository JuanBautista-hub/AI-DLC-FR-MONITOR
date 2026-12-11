import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  adaptStageFiles,
  type StageArtifact,
  type ViewStatus,
} from '../../intents/models/intent-view.models';
import { StageArtifactsComponent } from './stage-artifacts.component';

function artifact(
  name: string,
  path: string,
  overrides: Partial<StageArtifact> = {},
): StageArtifact {
  const [base] = adaptStageFiles({
    files: [{ unit: 'u2-pipeline-document', name, path, size: 2048, mtimeMs: 0 }],
  });
  return { ...base, ...overrides };
}

describe('StageArtifactsComponent', () => {
  let fixture: ComponentFixture<StageArtifactsComponent>;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  function setStatus(status: ViewStatus): void {
    fixture.componentRef.setInput('status', status);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StageArtifactsComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(StageArtifactsComponent);
  });

  it('muestra el estado de carga', () => {
    setStatus('loading');
    fixture.detectChanges();
    expect(find('stage-artifacts-loading')).not.toBeNull();
  });

  it('muestra un estado vacío claro cuando la etapa no produjo archivos', () => {
    setStatus('empty');
    fixture.detectChanges();
    expect(find('stage-artifacts-empty')?.textContent).toContain('no ha producido archivos');
  });

  it('muestra el error y permite reintentar', () => {
    setStatus('error');
    fixture.componentRef.setInput('error', 'No se pudieron leer los artefactos');
    fixture.detectChanges();

    expect(find('stage-artifacts-error')?.textContent).toContain('No se pudieron leer los artefactos');

    const retry = jasmine.createSpy('retry');
    fixture.componentInstance.retry.subscribe(retry);
    find('stage-artifacts-retry')?.click();
    expect(retry).toHaveBeenCalled();
  });

  it('lista los artefactos de la etapa con su unidad y tamaño', () => {
    setStatus('success');
    fixture.componentRef.setInput('stageName', 'functional-design');
    fixture.componentRef.setInput('artifacts', [
      artifact('functional-spec.md', 'aidlc/spaces/default/intents/x/functional-spec.md'),
      artifact('frontend-components.md', 'aidlc/spaces/default/intents/x/frontend-components.md'),
    ]);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('[data-testid="stage-artifact"]');
    expect(items.length).toBe(2);
    expect(find('stage-artifacts')?.textContent).toContain('functional-spec.md');
    expect(find('stage-artifacts')?.textContent).toContain('2.0 KB');
    expect(find('stage-artifacts')?.textContent).toContain('u2-pipeline-document');
  });

  it('emite el artefacto al abrirlo', () => {
    setStatus('success');
    fixture.componentRef.setInput('artifacts', [
      artifact('functional-spec.md', 'aidlc/spaces/default/intents/x/functional-spec.md'),
    ]);
    fixture.detectChanges();

    const opened: StageArtifact[] = [];
    fixture.componentInstance.open.subscribe((value: StageArtifact) => opened.push(value));
    find('stage-artifact')?.click();

    expect(opened.length).toBe(1);
    expect(opened[0].name).toBe('functional-spec.md');
  });

  it('marca el estado parcial cuando un artefacto no es legible', () => {
    setStatus('partial');
    fixture.componentRef.setInput('artifacts', [
      artifact('functional-spec.md', 'aidlc/spaces/default/intents/x/functional-spec.md'),
      artifact('roto.md', 'aidlc/spaces/default/intents/x/roto.md', { readable: false }),
    ]);
    fixture.detectChanges();

    expect(find('stage-artifacts-partial')).not.toBeNull();
    expect(find('artifact-unavailable')).not.toBeNull();
  });

  it('impide abrir un artefacto que no es legible', () => {
    setStatus('partial');
    fixture.componentRef.setInput('artifacts', [
      artifact('roto.md', 'aidlc/spaces/default/intents/x/roto.md', { readable: false }),
    ]);
    fixture.detectChanges();

    const opened: StageArtifact[] = [];
    fixture.componentInstance.open.subscribe((value: StageArtifact) => opened.push(value));
    const button = find('stage-artifact') as HTMLButtonElement;

    expect(button.disabled).toBeTrue();
    button.click();
    expect(opened).toEqual([]);
  });
});
