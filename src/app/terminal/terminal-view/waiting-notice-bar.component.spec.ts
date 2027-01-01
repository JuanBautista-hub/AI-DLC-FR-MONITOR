import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WaitingNoticeBarComponent } from './waiting-notice-bar.component';

describe('WaitingNoticeBarComponent', () => {
  let fixture: ComponentFixture<WaitingNoticeBarComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WaitingNoticeBarComponent] }).compileComponents();
    fixture = TestBed.createComponent(WaitingNoticeBarComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  function setInputs(inputs: {
    visible?: boolean;
    text?: string;
    error?: boolean;
    mode?: 'normal' | 'manual';
    gateCount?: number;
    gateState?: 'ok' | 'manual' | 'unreadable';
    manualMode?: boolean;
  }): void {
    for (const [key, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(key, value);
    }
    fixture.detectChanges();
  }

  function notice(): HTMLElement | null {
    return page.querySelector<HTMLElement>('[data-testid="waiting-notice"]');
  }

  it('con visible=false no renderiza nada en el DOM', () => {
    setInputs({ visible: false, text: 'El agente espera tu respuesta: Approve / Request Changes' });
    expect(notice()).toBeNull();
    expect(page.querySelector('[role="status"]')).toBeNull();
    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(page.textContent?.trim()).toBe('');
  });

  it('con visible=true y texto vacío no renderiza contenido', () => {
    setInputs({ visible: true, text: '' });
    expect(notice()).toBeNull();
    setInputs({ text: '   ' });
    expect(notice()).toBeNull();
  });

  it('muestra el texto en una región role=status con aria-live=polite', () => {
    setInputs({ visible: true, text: 'El agente espera tu respuesta: Approve / Request Changes' });
    const element = notice()!;
    expect(element).not.toBeNull();
    expect(element.getAttribute('role')).toBe('status');
    expect(element.getAttribute('aria-live')).toBe('polite');
    expect(element.textContent).toContain('El agente espera tu respuesta: Approve / Request Changes');
    expect(element.getAttribute('data-gate-count')).toBe('0');
    expect(element.getAttribute('data-gate-state')).toBe('ok');
    expect(element.getAttribute('data-mode')).toBe('normal');
    expect(element.getAttribute('data-manual-mode')).toBe('false');
    expect(element.getAttribute('data-error')).toBe('false');
    expect(element.querySelector('.fa-hourglass-half')).not.toBeNull();
  });

  it('refleja error, mode, manualMode, gateCount y gateState con indicadores no cromáticos', () => {
    setInputs({
      visible: true,
      text: 'No se pudo leer el estado de Gates (aidlc-state.md).',
      error: true,
      mode: 'normal',
      gateCount: 0,
      gateState: 'unreadable',
      manualMode: false,
    });
    let element = notice()!;
    expect(element.getAttribute('data-error')).toBe('true');
    expect(element.getAttribute('data-gate-state')).toBe('unreadable');
    expect(element.querySelector('.fa-triangle-exclamation')).not.toBeNull();
    expect(element.querySelector('i')?.getAttribute('aria-hidden')).toBe('true');

    setInputs({
      visible: true,
      text: 'Modo manual: responde con los comandos rápidos',
      error: false,
      mode: 'manual',
      gateState: 'manual',
      manualMode: true,
      gateCount: 0,
    });
    element = notice()!;
    expect(element.getAttribute('data-mode')).toBe('manual');
    expect(element.getAttribute('data-manual-mode')).toBe('true');
    expect(element.getAttribute('data-gate-state')).toBe('manual');
    expect(element.querySelector('.fa-hand')).not.toBeNull();

    setInputs({
      text: 'El agente espera tu respuesta: 2 Gates pendientes',
      mode: 'normal',
      gateState: 'ok',
      manualMode: false,
      gateCount: 2,
    });
    element = notice()!;
    expect(element.getAttribute('data-gate-count')).toBe('2');
    expect(element.getAttribute('data-gate-state')).toBe('ok');
    expect(element.textContent).toContain('2 Gates pendientes');
  });

  it('no contiene controles interactivos y actualiza el texto en la misma región viva', () => {
    setInputs({ visible: true, text: 'El agente espera tu respuesta: 1 Gates pendientes' });
    const element = notice()!;
    expect(element.querySelectorAll('button, a, input, select, textarea, [tabindex]').length).toBe(0);

    setInputs({ text: 'El agente espera tu respuesta: 3 Gates pendientes' });
    expect(notice()?.getAttribute('role')).toBe('status');
    expect(notice()?.getAttribute('aria-live')).toBe('polite');
    expect(notice()?.textContent).toContain('3 Gates pendientes');
  });
});
