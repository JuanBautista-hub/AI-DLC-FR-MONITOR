import { ComponentFixture, TestBed } from '@angular/core/testing';
import { QuickCommandBarComponent } from './quick-command-bar.component';

describe('QuickCommandBarComponent', () => {
  let fixture: ComponentFixture<QuickCommandBarComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [QuickCommandBarComponent] }).compileComponents();
    fixture = TestBed.createComponent(QuickCommandBarComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  function setInputs(inputs: {
    sessionActive?: boolean;
    gatePending?: boolean;
    gateState?: 'ok' | 'manual' | 'unreadable';
    manualMode?: boolean;
    stateError?: boolean;
    requestChangesPrefix?: string;
    moreMenuOpen?: boolean;
  }): void {
    for (const [key, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(key, value);
    }
    fixture.detectChanges();
  }

  function buttons(): HTMLButtonElement[] {
    return Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="quick-command-bar"] button'));
  }

  function button(id: string): HTMLButtonElement {
    return page.querySelector<HTMLButtonElement>(`[data-testid="quick-command-${id}"]`)!;
  }

  it('renderiza los cuatro botones de respuesta en orden y el botón [...] fuera de aria-hidden', () => {
    const list = buttons();
    expect(list.slice(0, 4).map((item) => item.textContent?.trim())).toEqual([
      'Approve',
      'Request Changes',
      'Looks correct',
      'Continue',
    ]);
    expect(list.slice(0, 4).map((item) => item.getAttribute('aria-label'))).toEqual([
      'Responder: Approve',
      'Insertar prefijo Request Changes en la terminal',
      'Responder: Looks correct',
      'Responder: Continue',
    ]);
    expect(list.map((item) => item.getAttribute('type'))).toEqual(['button', 'button', 'button', 'button', 'button']);
    const more = page.querySelector<HTMLButtonElement>('[data-testid="quick-command-more"]')!;
    expect(more).not.toBeNull();
    expect(more.closest('[aria-hidden="true"]')).toBeNull();
    expect(page.querySelector('[aria-hidden="true"] [data-testid="quick-command-more"]')).toBeNull();
    expect(page.querySelector('[data-testid="quick-command-bar-extra"]')?.getAttribute('aria-hidden')).toBeNull();
    expect(more.getAttribute('aria-label')).toBe('Más comandos');
    expect(more.getAttribute('title')).toBe('Más comandos');
    expect(more.getAttribute('aria-haspopup')).toBe('menu');
    expect(more.getAttribute('aria-expanded')).toBe('false');
    expect(more.querySelector('.fa-ellipsis')).not.toBeNull();
  });

  it('el botón [...] deshabilitado sin sesión es enfocable, tiene tooltip y no emite moreRequested', () => {
    const moreRequested = jasmine.createSpy('moreRequested');
    fixture.componentInstance.moreRequested.subscribe(moreRequested);
    setInputs({ sessionActive: false, gatePending: false, gateState: 'ok' });
    const more = page.querySelector<HTMLButtonElement>('[data-testid="quick-command-more"]')!;
    expect(more.getAttribute('aria-disabled')).toBe('true');
    expect(more.hasAttribute('disabled')).toBeFalse();
    expect(more.getAttribute('aria-describedby')).toBe('quick-command-more-tooltip');
    const tooltip = page.querySelector<HTMLElement>('#quick-command-more-tooltip')!;
    expect(tooltip).not.toBeNull();
    expect(tooltip.textContent?.trim()).toBe('Inicia una sesión para usar este control.');
    more.focus();
    expect(document.activeElement).toBe(more);
    more.click();
    more.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    more.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(moreRequested).not.toHaveBeenCalled();
  });

  it('el botón [...] habilitado con sesión emite moreRequested aunque no haya Gate pendiente', () => {
    const moreRequested = jasmine.createSpy('moreRequested');
    fixture.componentInstance.moreRequested.subscribe(moreRequested);
    setInputs({ sessionActive: true, gatePending: false, gateState: 'ok', manualMode: false });
    expect(button('approve').getAttribute('aria-disabled')).toBe('true');
    const more = page.querySelector<HTMLButtonElement>('[data-testid="quick-command-more"]')!;
    expect(more.getAttribute('aria-disabled')).toBeNull();
    expect(more.getAttribute('aria-describedby')).toBeNull();
    more.click();
    expect(moreRequested).toHaveBeenCalledTimes(1);
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    more.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBeTrue();
    expect(moreRequested).toHaveBeenCalledTimes(2);
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    more.dispatchEvent(space);
    expect(space.defaultPrevented).toBeTrue();
    expect(moreRequested).toHaveBeenCalledTimes(3);
  });

  it('refleja moreMenuOpen en aria-expanded del botón [...]', () => {
    setInputs({ sessionActive: true, gatePending: false, gateState: 'ok', moreMenuOpen: true });
    expect(page.querySelector('[data-testid="quick-command-more"]')?.getAttribute('aria-expanded')).toBe('true');
    setInputs({ moreMenuOpen: false });
    expect(page.querySelector('[data-testid="quick-command-more"]')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('sin sesión activa deshabilita los cuatro botones con tooltip de iniciar sesión, sin disabled nativo y enfocables', () => {
    setInputs({ sessionActive: false, gatePending: false, gateState: 'ok' });
    for (const id of ['approve', 'request-changes', 'looks-correct', 'continue']) {
      const control = button(id);
      expect(control.getAttribute('aria-disabled')).toBe('true');
      expect(control.hasAttribute('disabled')).toBeFalse();
      const describedBy = control.getAttribute('aria-describedby')!;
      expect(describedBy).toBe(`quick-command-tooltip-${id}`);
      const tooltip = page.querySelector<HTMLElement>(`#${describedBy}`)!;
      expect(tooltip).not.toBeNull();
      expect(tooltip.textContent).toBe('Inicia una sesión para usar este control.');
      control.focus();
      expect(document.activeElement).toBe(control);
    }
  });

  it('con sesión activa y sin Gate pendiente deshabilita con el tooltip de Gate pendiente', () => {
    setInputs({ sessionActive: true, gatePending: false, gateState: 'ok', manualMode: false });
    const control = button('approve');
    expect(control.getAttribute('aria-disabled')).toBe('true');
    expect(control.getAttribute('aria-describedby')).toBe('quick-command-tooltip-approve');
    expect(page.querySelector('#quick-command-tooltip-approve')?.textContent).toBe(
      'Disponible cuando haya un Gate pendiente.',
    );
  });

  it('habilita las respuestas con Gate pendiente y emite respond e insertToXterm con los valores fijos', () => {
    const respond = jasmine.createSpy('respond');
    const insert = jasmine.createSpy('insertToXterm');
    fixture.componentInstance.respond.subscribe(respond);
    fixture.componentInstance.insertToXterm.subscribe(insert);
    setInputs({ sessionActive: true, gatePending: true, gateState: 'ok' });

    for (const id of ['approve', 'request-changes', 'looks-correct', 'continue']) {
      expect(button(id).getAttribute('aria-disabled')).toBeNull();
      expect(button(id).getAttribute('aria-describedby')).toBeNull();
    }
    expect(page.querySelector('[data-testid="quick-command-tooltip"]')).toBeNull();

    button('approve').click();
    expect(respond).toHaveBeenCalledWith('Approve');
    button('looks-correct').click();
    expect(respond).toHaveBeenCalledWith('Looks correct');
    button('continue').click();
    expect(respond).toHaveBeenCalledWith('Continue');
    button('request-changes').click();
    expect(insert).toHaveBeenCalledWith('Request Changes: ');
    expect(respond).toHaveBeenCalledTimes(3);
  });

  it('habilita en modo manual y con gateState unreadable, e ignora activaciones deshabilitadas', () => {
    const respond = jasmine.createSpy('respond');
    fixture.componentInstance.respond.subscribe(respond);

    setInputs({ sessionActive: true, gatePending: false, gateState: 'manual', manualMode: true });
    expect(button('approve').getAttribute('aria-disabled')).toBeNull();
    button('approve').click();
    expect(respond).toHaveBeenCalledTimes(1);

    setInputs({ sessionActive: true, gatePending: false, gateState: 'unreadable', manualMode: false });
    expect(button('approve').getAttribute('aria-disabled')).toBeNull();
    button('approve').click();
    expect(respond).toHaveBeenCalledTimes(2);

    setInputs({ sessionActive: false, gatePending: true, gateState: 'ok', manualMode: false });
    button('approve').click();
    button('approve').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    button('approve').dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(respond).toHaveBeenCalledTimes(2);
  });

  it('stateError es informativo: marca aria-busy sin cambiar la habilitación ni los tooltips', () => {
    setInputs({ sessionActive: true, gatePending: true, gateState: 'ok', stateError: false });
    expect(page.querySelector('[data-testid="quick-command-bar"]')?.getAttribute('aria-busy')).toBeNull();
    expect(button('approve').getAttribute('aria-disabled')).toBeNull();

    setInputs({ stateError: true });
    expect(page.querySelector('[data-testid="quick-command-bar"]')?.getAttribute('aria-busy')).toBe('true');
    expect(button('approve').getAttribute('aria-disabled')).toBeNull();

    setInputs({ sessionActive: false, gatePending: false, gateState: 'ok', stateError: true });
    expect(button('approve').getAttribute('aria-disabled')).toBe('true');
    expect(page.querySelector('#quick-command-tooltip-approve')?.textContent).toBe(
      'Inicia una sesión para usar este control.',
    );
  });

  it('aplica la barra limpia de Propuesta 1: fondos claros, padding izquierdo suficiente y [...] shrink-0 a la derecha', () => {
    setInputs({ sessionActive: true, gatePending: true, gateState: 'ok' });
    const bar = page.querySelector<HTMLElement>('[data-testid="quick-command-bar"]')!;
    for (const name of [
      'bg-white',
      'border-b',
      'border-slate-200',
      'px-3',
      'py-1.5',
      'flex',
      'items-center',
      'justify-between',
      'gap-2',
    ]) {
      expect(bar.classList.contains(name)).withContext(`bar.${name}`).toBeTrue();
    }
    expect(bar.classList.contains('overflow-hidden')).toBeFalse();
    const barStyle = getComputedStyle(bar);
    expect(barStyle.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(barStyle.overflowX).not.toBe('hidden');
    expect(parseFloat(barStyle.paddingLeft)).toBeGreaterThanOrEqual(12);

    const approve = button('approve');
    expect(approve.textContent).toContain('Approve');
    expect(approve.classList.contains('overflow-hidden')).toBeFalse();
    expect(getComputedStyle(approve).overflow).not.toBe('hidden');
    const barRect = bar.getBoundingClientRect();
    const approveRect = approve.getBoundingClientRect();
    expect(approveRect.width).toBeGreaterThan(0);
    expect(approveRect.left - barRect.left).toBeGreaterThanOrEqual(12);

    const extra = page.querySelector<HTMLElement>('[data-testid="quick-command-bar-extra"]')!;
    expect(extra.classList.contains('relative')).toBeTrue();
    expect(extra.classList.contains('shrink-0')).toBeTrue();
    const more = page.querySelector<HTMLButtonElement>('[data-testid="quick-command-more"]')!;
    expect(extra.contains(more)).toBeTrue();
    expect(more.closest('.relative')).toBe(extra);
  });

  it('responde a teclado Enter y Espacio con una sola emisión y permite un prefijo personalizado', () => {
    const respond = jasmine.createSpy('respond');
    const insert = jasmine.createSpy('insertToXterm');
    fixture.componentInstance.respond.subscribe(respond);
    fixture.componentInstance.insertToXterm.subscribe(insert);
    setInputs({
      sessionActive: true,
      gatePending: true,
      gateState: 'ok',
      requestChangesPrefix: 'RC: ',
    });
    button('approve').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(respond).toHaveBeenCalledTimes(1);
    button('continue').dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(respond).toHaveBeenCalledTimes(2);
    button('request-changes').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    expect(insert).toHaveBeenCalledOnceWith('RC: ');
  });
});
