import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EMPTY } from 'rxjs';

import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { AgentTerminalComponent } from './agent-terminal.component';

describe('AgentTerminalComponent', () => {
  let fixture: ComponentFixture<AgentTerminalComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgentTerminalComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    spyOn(TestBed.inject(ViewerDataService), 'subscribeEvents').and.returnValue(EMPTY);
    fixture = TestBed.createComponent(AgentTerminalComponent);
    fixture.componentRef.setInput('token', 'local-token');
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.match(() => true).forEach((request) => request.flush({}));
    http.verify();
  });

  it('carga el estado, inicia y detiene la sesión PTY', () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' }, buffer: '' });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('[data-testid="agent-terminal"]')).not.toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-status"]')?.textContent).toContain('detenida');
    expect(page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')?.disabled).toBeFalse();
    expect(page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-stop"]')?.disabled).toBeTrue();

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    const start = http.expectOne('/api/agent/start');
    expect(start.request.body.cols).toBeGreaterThan(0);
    expect(start.request.headers.get('x-viewer-token')).toBe('local-token');
    start.flush({ ok: true, info: { available: true, running: true, cwd: 'C:/proyecto' } });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-status"]')?.textContent).toContain('ejecutando');
    const resizes = http.match('/api/agent/resize');
    for (const resize of resizes) resize.flush({ info: { available: true, running: true, cwd: 'C:/proyecto' } });

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-stop"]')!.click();
    const stop = http.expectOne('/api/agent/stop');
    expect(stop.request.headers.get('x-viewer-token')).toBe('local-token');
    stop.flush({ ok: true, info: { available: true, running: false, cwd: 'C:/proyecto' } });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-status"]')?.textContent).toContain('detenida');
  });

  it('minimiza, maximiza y restaura la ventana flotante', () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' }, buffer: '' });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const windowEl = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
    const screen = page.querySelector<HTMLElement>('[data-testid="agent-terminal-screen"]')!;
    const minimize = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-minimize"]')!;
    const maximize = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!;

    minimize.click();
    fixture.detectChanges();
    expect(windowEl.classList.contains('is-minimized')).toBeTrue();
    expect(screen.hidden).toBeTrue();
    expect(minimize.getAttribute('aria-label')).toBe('Restaurar terminal del agente');
    minimize.click();
    fixture.detectChanges();
    expect(windowEl.classList.contains('is-minimized')).toBeFalse();
    expect(screen.hidden).toBeFalse();

    maximize.click();
    fixture.detectChanges();
    expect(windowEl.classList.contains('is-maximized')).toBeTrue();
    expect(maximize.getAttribute('aria-label')).toBe('Restaurar tamaño de la terminal del agente');
    minimize.click();
    fixture.detectChanges();
    expect(windowEl.classList.contains('is-minimized')).toBeTrue();
    expect(windowEl.classList.contains('is-maximized')).toBeFalse();
    maximize.click();
    fixture.detectChanges();
    expect(windowEl.classList.contains('is-maximized')).toBeTrue();
    expect(windowEl.classList.contains('is-minimized')).toBeFalse();
  });

  it('permite arrastrar la ventana dentro del navegador sin arrastrar desde los controles', () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' }, buffer: '' });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const windowEl = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
    const header = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header"]')!;
    const minimize = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-minimize"]')!;
    spyOn(windowEl, 'getBoundingClientRect').and.returnValue({
      left: 14,
      top: 100,
      width: 400,
      height: 100,
      right: 414,
      bottom: 200,
      x: 14,
      y: 100,
      toJSON: () => ({}),
    } as DOMRect);

    minimize.dispatchEvent(
      new PointerEvent('pointerdown', { button: 0, pointerId: 1, clientX: 50, clientY: 110, bubbles: true }),
    );
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 80, clientY: 130, bubbles: true }));
    fixture.detectChanges();
    expect(windowEl.classList.contains('is-dragged')).toBeFalse();
    minimize.click();
    fixture.detectChanges();
    expect(windowEl.classList.contains('is-minimized')).toBeTrue();
    minimize.click();
    fixture.detectChanges();

    header.dispatchEvent(
      new PointerEvent('pointerdown', { button: 0, pointerId: 2, clientX: 50, clientY: 110, bubbles: true }),
    );
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 2, clientX: 150, clientY: 160, bubbles: true }));
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, clientX: 150, clientY: 160, bubbles: true }));
    fixture.detectChanges();
    expect(windowEl.classList.contains('is-dragged')).toBeTrue();
    expect(windowEl.style.left).toBe('114px');
    expect(windowEl.style.top).toBe('150px');
  });

  it('permite redimensionar la ventana desde la esquina inferior derecha', () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' }, buffer: '' });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const windowEl = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
    const handle = page.querySelector<HTMLElement>('[data-testid="agent-terminal-resize"]')!;
    expect(handle).not.toBeNull();
    spyOn(windowEl, 'getBoundingClientRect').and.returnValue({
      left: 10,
      top: 20,
      width: 400,
      height: 200,
      right: 410,
      bottom: 220,
      x: 10,
      y: 20,
      toJSON: () => ({}),
    } as DOMRect);

    handle.dispatchEvent(
      new PointerEvent('pointerdown', { button: 0, pointerId: 5, clientX: 100, clientY: 100, bubbles: true }),
    );
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 5, clientX: 200, clientY: 150, bubbles: true }));
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 5, clientX: 200, clientY: 150, bubbles: true }));
    fixture.detectChanges();
    expect(windowEl.style.width).toBe('500px');
    expect(windowEl.style.height).toBe('250px');
    expect(windowEl.style.left).toBe('10px');
    expect(windowEl.style.top).toBe('20px');

    const minimize = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-minimize"]')!;
    minimize.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-resize"]')).toBeNull();
    minimize.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-resize"]')).not.toBeNull();
    const maximize = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!;
    maximize.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-resize"]')).toBeNull();
    expect(windowEl.style.width).toBe('');
    expect(windowEl.style.height).toBe('');
  });

  it('pide confirmación al cerrar e indica el estado actual de la terminal', () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' }, buffer: '' });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const closed = jasmine.createSpy('closed');
    fixture.componentInstance.closed.subscribe(closed);
    const close = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-close"]')!;

    close.click();
    fixture.detectChanges();
    expect(page.querySelector('dialog[role="dialog"]')).not.toBeNull();
    expect(page.querySelector('#confirmation-title')?.textContent).toContain('Cerrar terminal del agente');
    expect(page.querySelector('#confirmation-message')?.textContent).toContain('Estado: detenida');
    page.querySelector<HTMLButtonElement>('dialog .btn:not(.primary)')!.click();
    fixture.detectChanges();
    expect(page.querySelector('dialog[role="dialog"]')).toBeNull();
    expect(closed).not.toHaveBeenCalled();

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    http
      .expectOne('/api/agent/start')
      .flush({ ok: true, info: { available: true, running: true, cwd: 'C:/proyecto' } });
    for (const resize of http.match('/api/agent/resize')) {
      resize.flush({ info: { available: true, running: true, cwd: 'C:/proyecto' } });
    }
    fixture.detectChanges();
    close.click();
    fixture.detectChanges();
    expect(page.querySelector('#confirmation-message')?.textContent).toContain('Estado: ejecutando');
    expect(page.querySelector('#confirmation-message')?.textContent).toContain('seguirá activa en el servidor');
    page.querySelector<HTMLButtonElement>('[data-testid="confirmation-confirm"]')!.click();
    fixture.detectChanges();
    expect(closed).toHaveBeenCalled();
  });

  it('ejecuta aidlc --doctor en la terminal cuando la sesión está activa', async () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' }, buffer: '' });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const doctor = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-doctor"]')!;
    expect(doctor.disabled).toBeTrue();
    expect(doctor.getAttribute('title')).toContain('Inicia la terminal');

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    http
      .expectOne('/api/agent/start')
      .flush({ ok: true, info: { available: true, running: true, cwd: 'C:/proyecto' } });
    for (const resize of http.match('/api/agent/resize')) {
      resize.flush({ info: { available: true, running: true, cwd: 'C:/proyecto' } });
    }
    fixture.detectChanges();
    expect(doctor.disabled).toBeFalse();
    expect(doctor.textContent).toContain('aidlc --doctor');
    doctor.click();
    await fixture.whenStable();
    const input = http.expectOne('/api/agent/input');
    expect(input.request.body).toEqual({ data: 'aidlc --doctor\r' });
    expect(input.request.headers.get('x-viewer-token')).toBe('local-token');
    input.flush({ ok: true });
  });

  it('muestra el error de inicio y deshabilita el arranque si node-pty no está disponible', () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush({
      info: { available: false, running: false, cwd: 'C:/proyecto', ptyError: 'módulo ausente' },
    });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('[data-testid="agent-terminal-error"]')?.textContent).toContain('módulo ausente');
    expect(page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')?.disabled).toBeTrue();
  });

  it('muestra el error del servidor si el arranque falla', () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' } });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    http
      .expectOne('/api/agent/start')
      .flush({ detail: 'No se pudo abrir la sesión.' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-error"]')?.textContent).toContain(
      'No se pudo abrir la sesión.',
    );
  });
});
