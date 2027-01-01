import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GateChipGroupComponent } from './gate-chip-group.component';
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

describe('GateChipGroupComponent', () => {
  let fixture: ComponentFixture<GateChipGroupComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [GateChipGroupComponent] }).compileComponents();
    fixture = TestBed.createComponent(GateChipGroupComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  function setInputs(inputs: {
    gates?: readonly GatePending[];
    sessionActive?: boolean;
    contextState?: 'ok' | 'no-intent' | 'unreadable';
    gateState?: 'ok' | 'manual' | 'unreadable';
    manualMode?: boolean;
    selectedGateId?: string | null;
  }): void {
    for (const [key, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(key, value);
    }
    fixture.detectChanges();
  }

  function chips(): HTMLButtonElement[] {
    return Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="gate-chip"]'));
  }

  it('sin sesión activa muestra Gate: sin gates sin chips aunque haya Gates en disco', () => {
    setInputs({
      gates: [gate('rough-mockups'), gate('requirements')],
      sessionActive: false,
      gateState: 'ok',
      selectedGateId: 'requirements',
    });
    const state = page.querySelector('[data-testid="gate-none"]')!;
    expect(state.textContent?.trim()).toBe('Gate: sin gates');
    expect(state.getAttribute('aria-label')).toBe('Sin Gates pendientes');
    expect(chips().length).toBe(0);
  });

  it('con sesión activa y sin Gates muestra Gate: sin gates sin chips', () => {
    setInputs({ gates: [], sessionActive: true, gateState: 'ok' });
    expect(page.querySelector('[data-testid="gate-none"]')?.textContent?.trim()).toBe('Gate: sin gates');
    expect(page.querySelector('[data-testid="gate-none"]')?.getAttribute('aria-label')).toBe('Sin Gates pendientes');
    expect(chips().length).toBe(0);
  });

  it('con Gates renderiza un chip por Gate con nombre accesible visible, tooltip y selección por defecto del primero', () => {
    setInputs({
      gates: [gate('rough-mockups'), gate('requirements')],
      sessionActive: true,
      gateState: 'ok',
      selectedGateId: null,
    });
    const buttons = chips();
    expect(buttons.length).toBe(2);
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(['Gate: rough-mockups', 'Gate: requirements']);
    expect(buttons[0].getAttribute('aria-label')).toBeNull();
    expect(buttons[0].getAttribute('title')).toBe('Gate pendiente: rough-mockups');
    expect(buttons[1].getAttribute('title')).toBe('Gate pendiente: requirements');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('false');
    expect(buttons[0].querySelector('.fa-check')).not.toBeNull();
    expect(buttons[1].querySelector('.fa-check')).toBeNull();
    expect(buttons[0].hasAttribute('disabled')).toBeFalse();
    expect(buttons[0].getAttribute('type')).toBe('button');
  });

  it('respeta la selección explícita y vuelve al primero si desaparece de gates', () => {
    setInputs({
      gates: [gate('rough-mockups'), gate('requirements')],
      sessionActive: true,
      gateState: 'ok',
      selectedGateId: 'requirements',
    });
    expect(chips()[1].getAttribute('aria-pressed')).toBe('true');
    expect(chips()[0].getAttribute('aria-pressed')).toBe('false');

    setInputs({
      gates: [gate('rough-mockups'), gate('delivery-planning')],
      selectedGateId: 'requirements',
    });
    expect(chips()[0].getAttribute('aria-pressed')).toBe('true');
    expect(chips()[1].getAttribute('aria-pressed')).toBe('false');
  });

  it('emite select con clic, Enter y Espacio, y Tab o Escape no cambian la selección', () => {
    const selected = jasmine.createSpy('select');
    fixture.componentInstance.select.subscribe(selected);
    setInputs({
      gates: [gate('rough-mockups'), gate('requirements')],
      sessionActive: true,
      gateState: 'ok',
      selectedGateId: null,
    });
    const second = chips()[1];

    second.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    second.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(selected).not.toHaveBeenCalled();

    second.click();
    expect(selected).toHaveBeenCalledWith('requirements');
    second.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(selected).toHaveBeenCalledTimes(2);
    second.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(selected).toHaveBeenCalledTimes(3);
    expect(selected.calls.mostRecent().args).toEqual(['requirements']);
  });

  it('con gateState manual muestra Gate no detectado con su aria-label y sin chips', () => {
    setInputs({
      gates: [gate('rough-mockups')],
      sessionActive: true,
      gateState: 'manual',
      manualMode: true,
    });
    const manual = page.querySelector('[data-testid="gate-manual"]')!;
    expect(manual.textContent?.trim()).toBe('Gate no detectado');
    expect(manual.getAttribute('aria-label')).toBe('No se pudo detectar un Gate claro; modo manual');
    expect(chips().length).toBe(0);
  });

  it('con gateState unreadable muestra Gate: error con el detalle accesible y sin chips', () => {
    setInputs({
      gates: [gate('rough-mockups')],
      sessionActive: true,
      gateState: 'unreadable',
    });
    const error = page.querySelector('[data-testid="gate-error"]')!;
    expect(error.textContent?.trim()).toBe('Gate: error');
    expect(error.getAttribute('aria-label')).toBe('No se pudo leer el estado de Gates (aidlc-state.md).');
    expect(chips().length).toBe(0);
  });

  it('escapa etiquetas de stage con HTML sin crear nodos ni aria-label sustituto', () => {
    const hostile = gate('malicioso', { stage: '<script>alert(1)</script> "x" | y' });
    setInputs({ gates: [hostile], sessionActive: true, gateState: 'ok' });
    const button = chips()[0];
    expect(button.querySelector('script')).toBeNull();
    expect(button.textContent).toContain('<script>alert(1)</script> "x" | y');
    expect(button.getAttribute('aria-label')).toBeNull();
    expect(button.getAttribute('title')).toBe('Gate pendiente: <script>alert(1)</script> "x" | y');
  });
});
