import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReviewArtifactButtonComponent } from './review-artifact-button.component';
import type { GatePending } from './terminal-api.models';

function gate(id: string, overrides: Partial<GatePending> = {}): GatePending {
  return {
    id,
    stage: id,
    artifactPath: `aidlc/spaces/default/intents/261230-demo/construction/${id}/${id}.md`,
    artifactExists: true,
    ...overrides,
  };
}

const NO_GATE = 'Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.';
const NO_ARTIFACT = 'Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar.';
const UNREADABLE = 'Revisar artefacto (no disponible). No se pudo leer el estado de Gates (aidlc-state.md).';

describe('ReviewArtifactButtonComponent', () => {
  let fixture: ComponentFixture<ReviewArtifactButtonComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ReviewArtifactButtonComponent] }).compileComponents();
    fixture = TestBed.createComponent(ReviewArtifactButtonComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  function setInputs(inputs: {
    gate?: GatePending | null;
    sessionActive?: boolean;
    contextState?: 'ok' | 'no-intent' | 'unreadable';
    gateState?: 'ok' | 'manual' | 'unreadable';
  }): void {
    for (const [key, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(key, value);
    }
    fixture.detectChanges();
  }

  function button(): HTMLButtonElement {
    return page.querySelector<HTMLButtonElement>('[data-testid="review-artifact-button"]')!;
  }

  function tooltip(): HTMLElement | null {
    return page.querySelector<HTMLElement>('[data-testid="review-artifact-tooltip"]');
  }

  it('habilitado con sesión, estado ok y artefacto existente: etiqueta visible, aria-label y apertura', () => {
    const opened = jasmine.createSpy('open');
    fixture.componentInstance.open.subscribe(opened);
    setInputs({ gate: gate('requirements'), sessionActive: true, gateState: 'ok' });
    const control = button();
    expect(control.getAttribute('aria-disabled')).toBeNull();
    expect(control.hasAttribute('disabled')).toBeFalse();
    expect(control.textContent?.trim()).toBe('Revisar artefacto');
    expect(control.querySelector('.fa-file-lines')).not.toBeNull();
    expect(control.getAttribute('aria-label')).toBe('Revisar artefacto de requirements');
    expect(control.getAttribute('aria-describedby')).toBeNull();
    expect(tooltip()).toBeNull();

    control.click();
    expect(opened).toHaveBeenCalledOnceWith(
      'aidlc/spaces/default/intents/261230-demo/construction/requirements/requirements.md',
    );
  });

  it('deshabilitado sin Gate seleccionado usa aria-disabled sin disabled nativo, enfocable y tooltip no-gate', () => {
    const opened = jasmine.createSpy('open');
    fixture.componentInstance.open.subscribe(opened);
    setInputs({ gate: null, sessionActive: true, gateState: 'ok' });
    const control = button();
    expect(control.getAttribute('aria-disabled')).toBe('true');
    expect(control.hasAttribute('disabled')).toBeFalse();
    expect(control.getAttribute('aria-label')).toBe(NO_GATE);
    const describedBy = control.getAttribute('aria-describedby')!;
    expect(describedBy).toBeTruthy();
    expect(tooltip()?.id).toBe(describedBy);
    expect(tooltip()?.textContent).toBe(NO_GATE);
    control.focus();
    expect(document.activeElement).toBe(control);

    control.click();
    control.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    control.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(opened).not.toHaveBeenCalled();
  });

  it('deshabilitado sin sesión activa usa el tooltip de no hay Gate pendiente aunque el Gate tenga artefacto', () => {
    setInputs({ gate: gate('requirements'), sessionActive: false, gateState: 'ok' });
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(button().getAttribute('aria-label')).toBe(NO_GATE);
    expect(tooltip()?.textContent).toBe(NO_GATE);
  });

  it('deshabilitado en modo manual usa el tooltip de no hay Gate pendiente', () => {
    setInputs({ gate: null, sessionActive: true, gateState: 'manual' });
    expect(button().getAttribute('aria-label')).toBe(NO_GATE);
    expect(tooltip()?.textContent).toBe(NO_GATE);
  });

  it('con gateState unreadable prioriza el tooltip de error de lectura aunque haya Gate con artefacto', () => {
    setInputs({ gate: gate('requirements'), sessionActive: true, gateState: 'unreadable' });
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(button().getAttribute('aria-label')).toBe(UNREADABLE);
    expect(tooltip()?.textContent).toBe(UNREADABLE);
  });

  it('deshabilitado si el Gate no tiene artifactPath o el archivo no existe, con el tooltip de Gate sin artefacto', () => {
    setInputs({ gate: gate('requirements', { artifactPath: null }), sessionActive: true, gateState: 'ok' });
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(button().getAttribute('aria-label')).toBe(NO_ARTIFACT);
    expect(tooltip()?.textContent).toBe(NO_ARTIFACT);

    setInputs({ gate: gate('requirements', { artifactExists: false }) });
    expect(button().getAttribute('aria-label')).toBe(NO_ARTIFACT);
    expect(tooltip()?.textContent).toBe(NO_ARTIFACT);
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(button().hasAttribute('disabled')).toBeFalse();
  });

  it('recalcula aria-label, tooltip y habilitación al cambiar el Gate seleccionado', () => {
    const opened = jasmine.createSpy('open');
    fixture.componentInstance.open.subscribe(opened);
    setInputs({ gate: gate('rough-mockups'), sessionActive: true, gateState: 'ok' });
    expect(button().getAttribute('aria-label')).toBe('Revisar artefacto de rough-mockups');

    setInputs({ gate: gate('requirements', { artifactPath: '' }) });
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(button().getAttribute('aria-label')).toBe(NO_ARTIFACT);

    setInputs({ gate: gate('delivery-planning') });
    expect(button().getAttribute('aria-disabled')).toBeNull();
    expect(button().getAttribute('aria-label')).toBe('Revisar artefacto de delivery-planning');
    button().click();
    expect(opened).toHaveBeenCalledOnceWith(
      'aidlc/spaces/default/intents/261230-demo/construction/delivery-planning/delivery-planning.md',
    );
  });

  it('habilita la activación por teclado Enter y Espacio emitiendo una sola vez la ruta', () => {
    const opened = jasmine.createSpy('open');
    fixture.componentInstance.open.subscribe(opened);
    setInputs({ gate: gate('requirements'), sessionActive: true, gateState: 'ok' });
    button().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(opened).toHaveBeenCalledTimes(1);
    button().dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(opened).toHaveBeenCalledTimes(2);
  });
});
