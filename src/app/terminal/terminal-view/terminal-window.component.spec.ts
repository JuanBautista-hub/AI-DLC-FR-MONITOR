import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import { Subject } from 'rxjs';
import { signal } from '@angular/core';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import type { EventStreamOpening } from '../../intents/services/shared-event-stream';
import { TerminalWindowComponent } from './terminal-window.component';
import { TerminalXtermAreaComponent } from './terminal-xterm-area.component';
import { TerminalPreferencesStore } from './terminal-preferences.store';
import { buildStorageKey } from './terminal-preferences.models';
import { TERMINAL_COPY } from './terminal-api.models';

const projectRoot = 'C:\\Proyectos\\Alfa';
const storageKey = buildStorageKey('default', projectRoot);

function rawState(running: boolean, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    info: {
      available: true,
      running,
      cwd: projectRoot,
      pid: running ? 10 : null,
      cols: 100,
      rows: 30,
      command: running ? 'opencode' : '',
      startedAt: null,
      exitCode: null,
      error: null,
      ptyError: null,
    },
    buffer: running ? 'salida inicial' : '',
    files: [],
    metrics: null,
    context: {
      intent: 'int-1',
      phase: 'CONSTRUCTION',
      stage: 'code-generation',
      status: 'Running',
      contextState: 'ok',
    },
    gates: [],
    gateState: 'ok',
    ...extra,
  };
}

describe('TerminalWindowComponent', () => {
  let fixture: ComponentFixture<TerminalWindowComponent>;
  let http: HttpTestingController;
  let events$: Subject<{ type: string; [key: string]: unknown }>;
  let openings$: Subject<EventStreamOpening>;
  let viewer: {
    subscribeEvents: jasmine.Spy;
    subscribeEventOpenings: jasmine.Spy;
    activeSpace: ReturnType<typeof signal<string>>;
  };
  let preferences: TerminalPreferencesStore;
  let page: HTMLElement;
  let component: TerminalWindowComponent;

  beforeEach(async () => {
    localStorage.clear();
    events$ = new Subject();
    openings$ = new Subject();
    viewer = {
      subscribeEvents: jasmine.createSpy('subscribeEvents').and.returnValue(events$.asObservable()),
      subscribeEventOpenings: jasmine.createSpy('subscribeEventOpenings').and.returnValue(openings$.asObservable()),
      activeSpace: signal('default'),
    };
    await TestBed.configureTestingModule({
      imports: [TerminalWindowComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: ViewerDataService, useValue: viewer }],
    }).compileComponents();
    fixture = TestBed.createComponent(TerminalWindowComponent);
    fixture.componentRef.setInput('token', 'tok');
    fixture.componentRef.setInput('projectRoot', projectRoot);
    preferences = TestBed.inject(TerminalPreferencesStore);
    http = TestBed.inject(HttpTestingController);
    component = fixture.componentInstance;
    page = fixture.nativeElement;
  });

  afterEach(() => {
    fixture.destroy();
    http.match(() => true).forEach((request) => request.flush(rawState(false)));
    http.verify();
    localStorage.clear();
  });

  function start(fixtureToDetect = fixture): void {
    fixtureToDetect.detectChanges();
  }

  function flushInitial(state: Record<string, unknown> = rawState(false)): void {
    start();
    http.expectOne('/api/agent').flush(state);
    fixture.detectChanges();
  }

  it('monta la ventana base con dialog, landmarks, foco inicial en Iniciar y estado de carga', () => {
    start();
    const dialog = page.querySelector('[role="dialog"]')!;
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('aria-modal')).toBe('false');
    expect(dialog.getAttribute('aria-labelledby')).toBe('agent-terminal-heading');
    expect(page.querySelector('header')).not.toBeNull();
    expect(page.querySelector('main[aria-label="Salida de la terminal"]')).not.toBeNull();
    expect(component.sessionState()).toBe('loading');
    expect(component.sessionActive()).toBeFalse();
    expect(page.querySelector('[role="status"]')?.textContent).toContain(TERMINAL_COPY.loading);
    const startButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(startButton.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(startButton);

    http.expectOne('/api/agent').flush(rawState(false));
    fixture.detectChanges();
    expect(component.sessionState()).toBe('idle');
    expect(component.sessionActive()).toBeFalse();
    expect(page.querySelector('[data-testid="terminal-xterm-idle"]')?.textContent).toContain(TERMINAL_COPY.idleLine1);
    expect(startButton.getAttribute('aria-disabled')).toBeNull();
  });

  it('loading pasa a active cuando GET /api/agent devuelve sesión activa', () => {
    flushInitial(rawState(true));
    expect(component.sessionState()).toBe('active');
    expect(component.sessionActive()).toBeTrue();
    expect(page.querySelector('main[aria-label="Salida de la terminal"] .xterm')).not.toBeNull();
  });

  it('iniciar sesión desde el menú guarda el último lanzador, pasa a active y enfoca xterm', async () => {
    const focusSpy = spyOn(Terminal.prototype, 'focus').and.callThrough();
    flushInitial();
    const startButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    startButton.click();
    fixture.detectChanges();
    expect(component.launcherMenuOpen()).toBeTrue();
    expect(startButton.getAttribute('aria-expanded')).toBe('true');
    await Promise.resolve();
    fixture.detectChanges();
    const option = page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!;
    expect(document.activeElement).toBe(option);
    const area = fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;
    const dimensions = area.dimensions();
    option.click();
    fixture.detectChanges();
    expect(component.launcherMenuOpen()).toBeFalse();
    expect(component.sessionState()).toBe('loading');
    const request = http.expectOne('/api/agent/start');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ command: 'opencode', cols: dimensions.cols, rows: dimensions.rows });
    expect(request.request.headers.get('x-viewer-token')).toBe('tok');
    request.flush({ ok: true, info: rawState(true)['info'] });
    fixture.detectChanges();
    expect(component.sessionState()).toBe('active');
    expect(component.sessionActive()).toBeTrue();
    expect(preferences.lastLauncher()).toBe('opencode');
    const stored = JSON.parse(localStorage.getItem(storageKey)!) as { lastLauncher: string };
    expect(stored.lastLauncher).toBe('opencode');
    await Promise.resolve();
    expect(focusSpy).toHaveBeenCalled();
  });

  it('un 400 de allowlist pasa a error, muestra Elegir lanzador y al pulsarlo abre el menú sin reenviar', async () => {
    flushInitial();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!.click();
    fixture.detectChanges();
    http.expectOne('/api/agent/start').flush(
      {
        type: '/problems/launcher-not-allowed',
        title: 'Lanzador no permitido',
        status: 400,
        detail: TERMINAL_COPY.allowlist,
        instance: '/api/agent/start',
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();
    expect(component.sessionState()).toBe('error');
    expect(component.sessionActive()).toBeFalse();
    const alert = page.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain(TERMINAL_COPY.allowlist);
    const action = page.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!;
    expect(action.textContent?.trim()).toBe(TERMINAL_COPY.chooseLauncher);
    expect(preferences.lastLauncher()).toBeNull();

    action.click();
    fixture.detectChanges();
    expect(component.launcherMenuOpen()).toBeTrue();
    http.expectNone('/api/agent/start');
    await Promise.resolve();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="launcher-option-opencode"]'));
  });

  it('un fallo de conexión muestra Reintentar y reintenta con el último lanzador válido', async () => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ lastLauncher: 'claude', updatedAt: '2026-01-01T00:00:00Z', history: [] }),
    );
    flushInitial();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!.click();
    fixture.detectChanges();
    http.expectOne('/api/agent/start').error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(component.sessionState()).toBe('error');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(TERMINAL_COPY.connection);
    const retry = page.querySelector<HTMLButtonElement>('[data-testid="terminal-alert-action"]')!;
    expect(retry.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    const area = fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;
    const dimensions = area.dimensions();

    retry.click();
    fixture.detectChanges();
    expect(component.sessionState()).toBe('loading');
    const request = http.expectOne('/api/agent/start');
    expect(request.request.body).toEqual({ command: 'claude', cols: dimensions.cols, rows: dimensions.rows });
    request.flush({ ok: true, info: rawState(true)['info'] });
    fixture.detectChanges();
    expect(component.sessionState()).toBe('active');
    expect(component.sessionActive()).toBeTrue();
    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(preferences.lastLauncher()).toBe('claude');
    await Promise.resolve();
  });

  it('un 501 de PTY no disponible muestra el copy exacto y mantiene la ventana operativa', () => {
    flushInitial();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!.click();
    fixture.detectChanges();
    http
      .expectOne('/api/agent/start')
      .flush({ detail: TERMINAL_COPY.sessionStart }, { status: 501, statusText: 'Not Implemented' });
    fixture.detectChanges();
    expect(component.sessionState()).toBe('error');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(TERMINAL_COPY.sessionStart);
    expect(page.querySelector('[data-testid="terminal-alert-action"]')?.textContent?.trim()).toBe(TERMINAL_COPY.retry);
    expect(page.querySelector('[data-testid="agent-terminal"]')).not.toBeNull();
  });

  it('un fallo de carga pasa a error y Reintentar repite GET /api/agent hasta volver a idle', () => {
    start();
    http.expectOne('/api/agent').error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(component.sessionState()).toBe('error');
    expect(component.sessionActive()).toBeFalse();
    expect(page.querySelector('[data-testid="terminal-xterm-error"]')?.textContent).toContain(
      TERMINAL_COPY.errorUnavailable,
    );
    const retryButton = page.querySelector<HTMLButtonElement>('[data-testid="terminal-xterm-retry"]')!;
    retryButton.click();
    fixture.detectChanges();
    expect(component.sessionState()).toBe('loading');
    http.expectOne('/api/agent').flush(rawState(false));
    fixture.detectChanges();
    expect(component.sessionState()).toBe('idle');
    expect(component.alert()).toBeNull();
  });

  it('un error de refresco conserva sessionActive y no rompe la sesión activa', () => {
    flushInitial(rawState(true));
    expect(component.sessionState()).toBe('active');
    jasmine.clock().install();
    try {
      events$.next({ type: 'change', path: 'aidlc-state.md' });
      jasmine.clock().tick(150);
      http.expectOne('/api/agent').flush({ detail: 'estado caído' }, { status: 500, statusText: 'Server Error' });
      fixture.detectChanges();
      expect(component.sessionState()).toBe('error');
      expect(component.sessionActive()).toBeTrue();
      expect(page.querySelector('main[aria-label="Salida de la terminal"] .xterm')).not.toBeNull();
      expect(page.querySelector('[role="alert"]')?.textContent).toContain('estado caído');
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('al terminar el proceso por SSE vuelve de active a idle sin sesión falsa', () => {
    flushInitial(rawState(true));
    expect(component.sessionState()).toBe('active');
    events$.next({
      type: 'agent',
      event: 'state',
      info: { available: true, running: false, cwd: projectRoot, cols: 100, rows: 30, command: '', exitCode: 0 },
    });
    fixture.detectChanges();
    expect(component.sessionState()).toBe('idle');
    expect(component.sessionActive()).toBeFalse();
    expect(page.querySelector('[data-testid="terminal-xterm-idle"]')).not.toBeNull();
  });

  it('con sesión activa los lanzadores quedan aria-disabled y el historial inserta sin Enter', async () => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        lastLauncher: 'opencode',
        updatedAt: '2026-01-01T00:00:00Z',
        history: [{ sequence: 1, command: 'echo hola', createdAt: '2026-01-01T00:00:00Z' }],
      }),
    );
    flushInitial(rawState(true));
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    await Promise.resolve();
    const launcher = page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!;
    expect(launcher.getAttribute('aria-disabled')).toBe('true');
    expect(launcher.hasAttribute('disabled')).toBeFalse();
    const entry = page.querySelector<HTMLButtonElement>('[data-testid="launcher-history-entry"]')!;
    entry.click();
    fixture.detectChanges();
    expect(component.launcherMenuOpen()).toBeFalse();
    const input = http.expectOne('/api/agent/input');
    expect(input.request.body).toEqual({ data: 'echo hola' });
    input.flush({ ok: true });
    expect(preferences.history().length).toBe(1);
    await Promise.resolve();
  });

  it('registra en el historial los comandos enviados con Enter desde xterm', () => {
    flushInitial(rawState(true));
    const area = fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;
    area.handleInput('ls -la');
    http.expectOne('/api/agent/input').flush({ ok: true });
    area.handleInput('\r');
    http.expectOne('/api/agent/input').flush({ ok: true });
    fixture.detectChanges();
    expect(preferences.history().length).toBe(1);
    expect(preferences.history()[0].command).toBe('ls -la');
    const persisted = JSON.parse(localStorage.getItem(storageKey)!) as { history: Array<{ command: string }> };
    expect(persisted.history[0].command).toBe('ls -la');
  });

  it('Escape cierra el menú y devuelve el foco a Iniciar', async () => {
    flushInitial();
    const startButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    startButton.click();
    fixture.detectChanges();
    await Promise.resolve();
    expect(component.launcherMenuOpen()).toBeTrue();
    const menu = page.querySelector<HTMLElement>('[role="menu"]')!;
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(component.launcherMenuOpen()).toBeFalse();
    expect(document.activeElement).toBe(startButton);
  });

  it('muestra el aviso de espera a los 5 s durante una carga lenta', () => {
    jasmine.clock().install();
    try {
      start();
      const pending = http.expectOne('/api/agent');
      jasmine.clock().tick(5000);
      fixture.detectChanges();
      const notice = page.querySelector('[data-testid="terminal-slow-notice"]')!;
      expect(notice).not.toBeNull();
      expect(notice.getAttribute('role')).toBe('status');
      expect(notice.textContent).toContain(TERMINAL_COPY.slowConnection);
      pending.flush(rawState(false));
      fixture.detectChanges();
      expect(page.querySelector('[data-testid="terminal-slow-notice"]')).toBeNull();
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('envía en start las dimensiones reales del xterm visible', () => {
    spyOn(FitAddon.prototype, 'proposeDimensions').and.returnValue({ cols: 92, rows: 27 });
    flushInitial(rawState(true));
    const area = fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;
    expect(area.dimensions()).toEqual({ cols: 92, rows: 27 });
    const initialResize = http.expectOne('/api/agent/resize');
    expect(initialResize.request.body).toEqual({ cols: 92, rows: 27 });
    initialResize.flush({ info: rawState(true)['info'] });

    events$.next({
      type: 'agent',
      event: 'state',
      info: { available: true, running: false, cwd: projectRoot, cols: 92, rows: 27, command: '', exitCode: 0 },
    });
    fixture.detectChanges();
    expect(component.sessionState()).toBe('idle');
    expect(area.dimensions()).toEqual({ cols: 92, rows: 27 });

    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-opencode"]')!.click();
    fixture.detectChanges();
    const startRequest = http.expectOne('/api/agent/start');
    expect(startRequest.request.body).toEqual({ command: 'opencode', cols: 92, rows: 27 });
    startRequest.flush({ ok: true, info: rawState(true)['info'] });
    fixture.detectChanges();
  });

  it('propaga el reajuste de FitAddon con POST /api/agent/resize', () => {
    const observers: ResizeObserverCallback[] = [];
    const original = (window as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    class FakeResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        observers.push(callback);
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver = FakeResizeObserver;
    try {
      const propose = spyOn(FitAddon.prototype, 'proposeDimensions').and.returnValue({ cols: 90, rows: 25 });
      flushInitial(rawState(true));
      const initial = http.expectOne('/api/agent/resize');
      expect(initial.request.method).toBe('POST');
      expect(initial.request.body).toEqual({ cols: 90, rows: 25 });
      expect(initial.request.headers.get('x-viewer-token')).toBe('tok');
      initial.flush({ info: rawState(true)['info'] });

      propose.and.returnValue({ cols: 72, rows: 21 });
      expect(observers.length).toBe(1);
      observers[0]([], {} as ResizeObserver);
      const resized = http.expectOne('/api/agent/resize');
      expect(resized.request.body).toEqual({ cols: 72, rows: 21 });
      resized.flush({ info: rawState(true)['info'] });
    } finally {
      (window as unknown as { ResizeObserver: unknown }).ResizeObserver = original;
    }
  });

  it('serializa la entrada de xterm manteniendo el orden de los eventos', () => {
    flushInitial(rawState(true));
    const area = fixture.debugElement.query(By.directive(TerminalXtermAreaComponent))
      .componentInstance as TerminalXtermAreaComponent;

    area.handleInput('a');
    area.handleInput('b');
    area.handleInput('\r');

    const pending = http.match('/api/agent/input');
    expect(pending.length).toBe(1);
    expect(pending[0].request.body).toEqual({ data: 'a' });
    pending[0].flush({ ok: true });

    const second = http.expectOne('/api/agent/input');
    expect(second.request.body).toEqual({ data: 'b' });
    second.flush({ ok: true });

    const third = http.expectOne('/api/agent/input');
    expect(third.request.body).toEqual({ data: '\r' });
    third.flush({ ok: true });

    fixture.detectChanges();
    expect(preferences.history().length).toBe(1);
    expect(preferences.history()[0].command).toBe('ab');
  });

  it('muestra el aviso de espera a los 5 s si un refresco de estado del SSE tarda más', () => {
    jasmine.clock().install();
    try {
      flushInitial();
      events$.next({ type: 'change', path: 'aidlc-state.md' });
      jasmine.clock().tick(150);
      const pending = http.expectOne('/api/agent');
      jasmine.clock().tick(4999);
      fixture.detectChanges();
      expect(page.querySelector('[data-testid="terminal-slow-notice"]')).toBeNull();
      jasmine.clock().tick(1);
      fixture.detectChanges();
      const notice = page.querySelector('[data-testid="terminal-slow-notice"]')!;
      expect(notice).not.toBeNull();
      expect(notice.textContent).toContain(TERMINAL_COPY.slowConnection);
      pending.flush(rawState(false));
      fixture.detectChanges();
      expect(page.querySelector('[data-testid="terminal-slow-notice"]')).toBeNull();
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('expone lastLauncher e history como inputs del contrato C3 con el store por defecto', async () => {
    fixture.componentRef.setInput('lastLauncher', 'claude');
    fixture.componentRef.setInput('history', [{ sequence: 1, command: 'npm test', createdAt: '2026-01-01T00:00:00Z' }]);
    flushInitial();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!.click();
    fixture.detectChanges();
    await Promise.resolve();
    const claude = page.querySelector<HTMLButtonElement>('[data-testid="launcher-option-claude"]')!;
    expect(claude.querySelector('.fa-check')).not.toBeNull();
    const entry = page.querySelector<HTMLButtonElement>('[data-testid="launcher-history-entry"]')!;
    expect(entry.textContent).toContain('npm test');
  });
});
