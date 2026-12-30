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
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-start-menu"]')).not.toBeNull();
    expect(http.match('/api/agent/start').length).toBe(0);
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start-opencode"]')!.click();
    const start = http.expectOne('/api/agent/start');
    expect(start.request.body.cols).toBeGreaterThan(0);
    expect(start.request.body.command).toBe('opencode');
    expect(start.request.headers.get('x-viewer-token')).toBe('local-token');
    start.flush({ ok: true, info: { available: true, running: true, cwd: 'C:/proyecto' } });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-status"]')?.textContent).toContain('ejecutando');
    const resizes = http.match('/api/agent/resize');
    for (const resize of resizes) resize.flush({ info: { available: true, running: true, cwd: 'C:/proyecto' } });

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-stop"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('dialog[role="dialog"]')).not.toBeNull();
    expect(page.querySelector('#confirmation-title')?.textContent).toContain('Detener terminal del agente');
    expect(page.querySelector('#confirmation-message')?.textContent).toContain('Estado: ejecutando');
    page.querySelector<HTMLButtonElement>('dialog .btn:not(.primary)')!.click();
    fixture.detectChanges();
    expect(page.querySelector('dialog[role="dialog"]')).toBeNull();
    expect(http.match('/api/agent/stop').length).toBe(0);

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-stop"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="confirmation-confirm"]')!.click();
    const stop = http.expectOne('/api/agent/stop');
    expect(stop.request.headers.get('x-viewer-token')).toBe('local-token');
    stop.flush({ ok: true, info: { available: true, running: false, cwd: 'C:/proyecto' } });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-status"]')?.textContent).toContain('detenida');
  });

  it('ofrece opencode, claude, kiro-cli y Otro (solo terminal) en el botón play', () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' }, buffer: '' });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const startButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    startButton.click();
    fixture.detectChanges();
    expect(startButton.getAttribute('aria-expanded')).toBe('true');
    const menu = page.querySelector<HTMLElement>('[data-testid="agent-terminal-start-menu"]')!;
    expect(menu.getAttribute('role')).toBe('menu');
    const labels = Array.from(menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')).map((button) =>
      button.textContent?.trim(),
    );
    expect(labels).toEqual(['opencode', 'claude', 'kiro-cli', 'Otro (solo terminal)']);

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start-other"]')!.click();
    const start = http.expectOne('/api/agent/start');
    expect(start.request.body.command).toBe('');
    start.flush({ ok: true, info: { available: true, running: true, cwd: 'C:/proyecto' } });
    for (const resize of http.match('/api/agent/resize')) {
      resize.flush({ info: { available: true, running: true, cwd: 'C:/proyecto' } });
    }
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-start-menu"]')).toBeNull();
  });

  it('abre la terminal en una ventana flotante (Picture-in-Picture) y la devuelve al cerrarla', async () => {
    const pipDoc = document.implementation.createHTMLDocument('pip');
    const listeners = new Map<string, EventListener>();
    const pipWindow = {
      document: pipDoc,
      addEventListener: (type: string, listener: EventListener) => {
        listeners.set(type, listener);
      },
      removeEventListener: (type: string) => {
        listeners.delete(type);
      },
      close: jasmine.createSpy('close'),
    } as unknown as Window;
    const api = {
      window: null,
      requestWindow: jasmine.createSpy('requestWindow').and.resolveTo(pipWindow),
    };
    const descriptor = Object.getOwnPropertyDescriptor(window, 'documentPictureInPicture');
    Object.defineProperty(window, 'documentPictureInPicture', { configurable: true, value: api });
    const styleProbe = document.createElement('style');
    styleProbe.textContent = '.pip-probe { color: red; }';
    document.head.append(styleProbe);

    try {
      fixture.detectChanges();
      http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' }, buffer: '' });
      fixture.detectChanges();
      const page: HTMLElement = fixture.nativeElement;
      const pipButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!;
      expect(pipButton.disabled).toBeFalse();
      expect(pipButton.getAttribute('title')).toContain('ventana flotante');
      pipButton.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(api.requestWindow).toHaveBeenCalledWith({ width: 560, height: 380 });
      expect(page.querySelector('[data-testid="agent-terminal"]')).withContext('sale del documento').toBeNull();
      const moved = pipDoc.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      expect(moved).not.toBeNull();
      expect(moved.classList.contains('is-pip')).toBeTrue();
      expect(pipDoc.body.classList.contains('agent-terminal-pip')).toBeTrue();
      expect(pipDoc.head.textContent).toContain('.pip-probe');

      const close = listeners.get('pagehide');
      expect(close).toBeDefined();
      close!(new Event('pagehide'));
      fixture.detectChanges();
      expect(pipDoc.querySelector('[data-testid="agent-terminal"]')).toBeNull();
      const restored = page.querySelector<HTMLElement>('[data-testid="agent-terminal"]')!;
      expect(restored).not.toBeNull();
      expect(restored.classList.contains('is-pip')).toBeFalse();
    } finally {
      styleProbe.remove();
      if (descriptor) Object.defineProperty(window, 'documentPictureInPicture', descriptor);
      else Reflect.deleteProperty(window, 'documentPictureInPicture');
    }
  });

  it('deshabilita Picture-in-Picture cuando el navegador no lo soporta', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'documentPictureInPicture');
    Object.defineProperty(window, 'documentPictureInPicture', { configurable: true, value: undefined });
    try {
      fixture.detectChanges();
      http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' }, buffer: '' });
      fixture.detectChanges();
      const page: HTMLElement = fixture.nativeElement;
      const pipButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!;
      expect(pipButton.disabled).toBeTrue();
      expect(pipButton.getAttribute('title')).toContain('no está disponible');
    } finally {
      if (descriptor) Object.defineProperty(window, 'documentPictureInPicture', descriptor);
      else Reflect.deleteProperty(window, 'documentPictureInPicture');
    }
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
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start-opencode"]')!.click();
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
    const more = () => page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-commands-more"]')!;
    more().click();
    fixture.detectChanges();
    let doctor = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-doctor"]')!;
    expect(doctor.disabled).toBeTrue();
    expect(doctor.getAttribute('title')).toContain('Inicia la terminal');

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start-opencode"]')!.click();
    http
      .expectOne('/api/agent/start')
      .flush({ ok: true, info: { available: true, running: true, cwd: 'C:/proyecto' } });
    for (const resize of http.match('/api/agent/resize')) {
      resize.flush({ info: { available: true, running: true, cwd: 'C:/proyecto' } });
    }
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-commands-menu"]')).toBeNull();
    more().click();
    fixture.detectChanges();
    doctor = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-doctor"]')!;
    expect(doctor.disabled).toBeFalse();
    expect(doctor.textContent).toContain('aidlc --doctor');
    doctor.click();
    await fixture.whenStable();
    const input = http.expectOne('/api/agent/input');
    expect(input.request.body).toEqual({ data: 'aidlc --doctor\r' });
    expect(input.request.headers.get('x-viewer-token')).toBe('local-token');
    input.flush({ ok: true });
  });

  it('muestra los comandos primarios y el menú agrupado deshabilitados sin sesión activa', async () => {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' }, buffer: '' });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const toolbar = page.querySelector<HTMLElement>('[data-testid="agent-terminal-commands"]')!;
    expect(toolbar.getAttribute('role')).toBe('toolbar');
    for (const id of ['approve', 'request-changes', 'looks-correct', 'continue', 'status', 'resume']) {
      const button = page.querySelector<HTMLButtonElement>(`[data-testid="agent-terminal-cmd-${id}"]`);
      expect(button).withContext(id).not.toBeNull();
      expect(button!.disabled).withContext(id).toBeTrue();
      expect(button!.getAttribute('title')).toContain('Inicia la terminal');
    }
    expect(page.querySelector('[data-testid="agent-terminal-commands-menu"]')).toBeNull();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-commands-more"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-commands-menu"]')).not.toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-command-group-gate"]')?.textContent).toContain(
      'Approve Plan',
    );
    expect(page.querySelector('[data-testid="agent-terminal-command-group-flow"]')?.textContent).toContain('Done');
    expect(page.querySelector('[data-testid="agent-terminal-command-group-session"]')?.textContent).toContain('Park');
    expect(page.querySelector('[data-testid="agent-terminal-command-group-utility"]')?.textContent).toContain(
      'aidlc --doctor',
    );
    expect(page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-doctor"]')?.disabled).toBeTrue();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-commands-menu"]')).toBeNull();
  });

  it('envía los comandos primarios con Enter cuando la sesión está activa', async () => {
    const page = await startActiveSession();
    const cases: Array<[string, string]> = [
      ['approve', 'Approve\r'],
      ['looks-correct', 'Looks correct\r'],
      ['continue', 'continue\r'],
      ['status', 'status\r'],
      ['resume', '/aidlc --resume\r'],
    ];
    for (const [id, expected] of cases) {
      const button = page.querySelector<HTMLButtonElement>(`[data-testid="agent-terminal-cmd-${id}"]`)!;
      expect(button.disabled).withContext(id).toBeFalse();
      button.click();
      await fixture.whenStable();
      const input = http.expectOne('/api/agent/input');
      expect(input.request.body).toEqual({ data: expected });
      expect(input.request.headers.get('x-viewer-token')).toBe('local-token');
      input.flush({ ok: true });
    }
  });

  it('Request Changes inserta el texto sin Enter para escribir el motivo', async () => {
    const page = await startActiveSession();
    const button = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-cmd-request-changes"]')!;
    expect(button.getAttribute('title')).toContain('Insertar');
    button.click();
    await fixture.whenStable();
    const input = http.expectOne('/api/agent/input');
    expect(input.request.body).toEqual({ data: 'Request Changes: ' });
    input.flush({ ok: true });
  });

  it('envía los comandos del menú Más y lo cierra al ejecutar', async () => {
    const page = await startActiveSession();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-commands-more"]')!.click();
    fixture.detectChanges();
    const status = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-cmd-aidlc-status"]')!;
    expect(status).withContext('comando en menú').not.toBeNull();
    status.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-commands-menu"]')).toBeNull();
    const input = http.expectOne('/api/agent/input');
    expect(input.request.body).toEqual({ data: '/aidlc --status\r' });
    input.flush({ ok: true });

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-commands-more"]')!.click();
    fixture.detectChanges();
    const park = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-cmd-park"]')!;
    expect(park).withContext('comando park en menú').not.toBeNull();
    park.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-commands-menu"]')).toBeNull();
    const parkInput = http.expectOne('/api/agent/input');
    expect(parkInput.request.body).toEqual({ data: '/aidlc park\r' });
    parkInput.flush({ ok: true });
  });

  async function startActiveSession(): Promise<HTMLElement> {
    fixture.detectChanges();
    http.expectOne('/api/agent').flush({ info: { available: true, running: false, cwd: 'C:/proyecto' }, buffer: '' });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start-opencode"]')!.click();
    http
      .expectOne('/api/agent/start')
      .flush({ ok: true, info: { available: true, running: true, cwd: 'C:/proyecto' } });
    for (const resize of http.match('/api/agent/resize')) {
      resize.flush({ info: { available: true, running: true, cwd: 'C:/proyecto' } });
    }
    fixture.detectChanges();
    return page;
  }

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
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start-other"]')!.click();
    http
      .expectOne('/api/agent/start')
      .flush({ detail: 'No se pudo abrir la sesión.' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="agent-terminal-error"]')?.textContent).toContain(
      'No se pudo abrir la sesión.',
    );
  });
});
