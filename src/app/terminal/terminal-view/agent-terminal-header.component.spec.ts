import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AgentTerminalHeaderComponent } from './agent-terminal-header.component';
import { TERMINAL_COPY } from './terminal-api.models';

describe('AgentTerminalHeaderComponent', () => {
  let fixture: ComponentFixture<AgentTerminalHeaderComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AgentTerminalHeaderComponent] }).compileComponents();
    fixture = TestBed.createComponent(AgentTerminalHeaderComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('muestra el título h2 Terminal del agente y el landmark header', () => {
    const header = page.querySelector('header')!;
    expect(header).not.toBeNull();
    const title = page.querySelector('h2#agent-terminal-heading')!;
    expect(title.textContent).toContain(TERMINAL_COPY.title);
  });

  it('el botón Iniciar tiene aria-label, aria-haspopup y aria-expanded según menuOpen', () => {
    const button = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(button.getAttribute('aria-label')).toBe(TERMINAL_COPY.startAriaLabel);
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.textContent).toContain(TERMINAL_COPY.startButton);
    const icon = button.querySelector('i')!;
    expect(icon.classList.contains('fa-play')).toBeTrue();
    expect(icon.getAttribute('aria-hidden')).toBe('true');

    fixture.componentRef.setInput('menuOpen', true);
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('emite startRequested al pulsar y permanece habilitado con sesión activa', () => {
    const requested = jasmine.createSpy('startRequested');
    fixture.componentInstance.startRequested.subscribe(requested);
    fixture.componentRef.setInput('sessionActive', true);
    fixture.detectChanges();
    const button = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(button.getAttribute('aria-disabled')).toBeNull();
    expect(button.disabled).toBeFalse();
    button.click();
    expect(requested).toHaveBeenCalledTimes(1);
  });

  it('durante la carga marca aria-disabled sin disabled nativo e ignora el clic', () => {
    const requested = jasmine.createSpy('startRequested');
    fixture.componentInstance.startRequested.subscribe(requested);
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    const button = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.hasAttribute('disabled')).toBeFalse();
    button.click();
    expect(requested).not.toHaveBeenCalled();
  });

  it('es el primer elemento enfocable y focusStartButton enfoca el botón', () => {
    const focusable = Array.from(page.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]'));
    expect(focusable.length).toBe(1);
    const button = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(focusable[0]).toBe(button);
    fixture.componentInstance.focusStartButton();
    expect(document.activeElement).toBe(button);
  });

  it('la cabecera base no incluye controles de U3', () => {
    const buttons = page.querySelectorAll('button');
    expect(buttons.length).toBe(1);
    expect(page.textContent).not.toContain('Menú de ventana');
    expect(page.textContent).not.toContain('Cerrar ventana');
    expect(page.querySelector('[data-testid="agent-terminal-stop"]')).toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-minimize"]')).toBeNull();
  });
});
